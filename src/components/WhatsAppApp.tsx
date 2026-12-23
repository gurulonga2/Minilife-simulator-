import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Plus,
  MoreVertical,
  Search,
  ChevronLeft,
  Phone,
  Video,
  Camera,
  Mic,
  Send,
  Smile,
  X,
  Check,
  CheckCheck,
  Play,
  Pause,
  Image as ImageIcon,
  User,
  Settings as SettingsIcon,
  UserPlus,
  Star,
  Users,
  Moon,
  Sun,
  Reply,
  ShieldAlert,
  Trash2,
  CheckCircle2,
  Link2,
  Lock,
  ChevronRight,
  MessageCircle,
  Pencil,
  AlertTriangle,
  Layers,
  Paperclip,
  FileText,
} from 'lucide-react';
import { useHardwareState } from '../lib/hardware';
import {
  FileAttachmentMeta,
  registerSessionFile,
  openFileInFilesApp,
  formatFileSize,
} from '../lib/filesSession';
import { saveWAMedia, getWAMediaUrl, deleteWAMedia } from '../lib/whatsappMediaDb';
import { getHeavyItem, setHeavyItem } from '../lib/db';
import { pushSystemNotification } from '../lib/notifications';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';
import {
  TOOLS_STATE_EVENT,
  ToolsChatAttachment,
  ToolsPendingDispatch,
  clearPendingToolDispatch,
  consumeToolUsageAfterDispatch,
  matchToolsWebsiteInText,
  readPendingToolDispatch,
} from '../lib/toolsCom';
import {
  ToolsVideoEditBubble,
  ToolsWebsiteLinkPreviewBubble,
  ToolsWhatsAppAudioBubble,
  ToolsWhatsAppVideoCallBubble,
} from './ToolsMessageBubbles';
import {
  WAStatusItem,
  WAStatusReplyMeta,
  WAStatusType,
  buildStatusReplyMeta,
  filterActiveStatuses,
  getOwnerStatusRingState,
  loadStatusesForAccount,
  loadStatusesFromIDB,
  saveStatusesForAccount,
} from '../lib/whatsappStatus';
import {
  WAContactStatusActionModal,
  WAMyStatusListScreen,
  WAStatusBottomNav,
  WAStatusComposerModal,
  WAStatusReplyBubbleCard,
  WAStatusRingIcon,
  WAStatusUpdatesTab,
  WAStatusViewerModal,
} from './WhatsAppStatusUI';

interface WhatsAppAppProps {
  systemTime: Date;
  onTriggerNotification?: (appName: string, title: string, message: string) => void;
  addLog?: (msg: string) => void;
}

export interface WAGroupMember {
  id: string;
  name: string;
  phone?: string;
  avatarMediaId?: string;
  isContact?: boolean;
}

export interface WAResolvedGroupMember {
  id: string;
  name: string;
  phone: string;
  avatarMediaId?: string;
  isSavedContact: boolean;
}

export interface WAContact {
  id: string;
  name: string;
  phone: string;
  avatarMediaId?: string;
  isFavorite?: boolean;
  isGroup?: boolean;
  isUnsavedMember?: boolean;
  sourceGroupId?: string;
  memberIds?: string[];
  nonContactMembers?: WAGroupMember[];
  inviteCode?: string;
  unreadCount: number;
  lastSeen?: string;
  createdAt: number;
}

export interface WAReplyRef {
  id: string;
  senderName: string;
  preview: string;
}

export interface WAMessage {
  id: string;
  contactId: string;
  sender: 'user' | 'contact';
  senderContactId?: string;
  senderName?: string;
  senderAvatarMediaId?: string;
  type: 'text' | 'image' | 'audio';
  text?: string;
  mediaId?: string;
  mediaIds?: string[];
  mimeType?: string;
  durationSec?: number;
  timestamp: string;
  createdAt: number;
  status: 'single' | 'double-grey' | 'double-blue';
  reaction?: string;
  replyTo?: WAReplyRef;
  statusReply?: WAStatusReplyMeta;
  isEdited?: boolean;
  toolAttachment?: ToolsChatAttachment;
  fileAttachment?: FileAttachmentMeta;
}

export interface WAProfile {
  name: string;
  phone: string;
  avatarMediaId?: string;
}

export interface WAAccount extends WAProfile {
  id: string;
  createdAt: number;
}

export interface WASettings {
  theme: 'light' | 'dark';
  myBubbleColor: string;
  contactBubbleColor: string;
}

type ChatFilter = 'All' | 'Unread' | 'Favorites' | 'Groups';

const LS_CONTACTS = 'wa_contacts';
const LS_MESSAGES = 'wa_messages';
const LS_WHATSAPP_CHATS = 'whatsappChats';
const LS_PROFILE = 'wa_profile';
const LS_ACCOUNTS = 'wa_accounts';
const LS_ACTIVE_ACCOUNT = 'wa_active_account';
const LS_SETTINGS = 'wa_settings';
const LS_THEME = 'wa_theme';

const contactsKeyFor = (accountId: string) => `wa_contacts_${accountId}`;
const messagesKeyFor = (accountId: string) => `wa_messages_${accountId}`;
const draftsKeyFor = (accountId: string) => `wa_drafts_${accountId}`;

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const EXPANDED_EMOJIS = [
  '👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '👏',
  '🎉', '😍', '🤔', '😭', '😎', '🥳', '💯', '✅',
  '🤯', '😅', '🤝', '👀', '💀', '🫶', '✨', '🚀',
];

const MY_BUBBLE_PRESETS = [
  { label: 'Classic Green', light: '#D9FDD3', dark: '#005C4B', color: '#D9FDD3' },
  { label: 'Emerald', light: '#DCF8C6', dark: '#075E54', color: '#005C4B' },
  { label: 'Ocean Blue', light: '#D6EBFF', dark: '#0C4A6E', color: '#0284C7' },
  { label: 'Royal Indigo', light: '#E0E7FF', dark: '#312E81', color: '#4F46E5' },
  { label: 'Rose', light: '#FFE4E6', dark: '#881337', color: '#E11D48' },
];

const CONTACT_BUBBLE_PRESETS = [
  { label: 'Default White/Slate', color: '#FFFFFF' },
  { label: 'Dark Slate', color: '#202C33' },
  { label: 'Warm Sand', color: '#FEF3C7' },
  { label: 'Soft Gray', color: '#F4F4F5' },
  { label: 'Deep Teal', color: '#134E4A' },
];

const formatMessageTime = (date: Date): string => {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
};

const getDateKeyForTimestamp = (ts: number): string => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const getOrdinalSuffix = (day: number): string => {
  if (day >= 11 && day <= 13) return 'th';
  switch (day % 10) {
    case 1:
      return 'st';
    case 2:
      return 'nd';
    case 3:
      return 'rd';
    default:
      return 'th';
  }
};

const formatWhatsAppDateLabel = (msgTs: number, simNowMs: number): string => {
  const msgDate = new Date(msgTs);
  const nowDate = new Date(simNowMs);
  const msgDayStart = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate()).getTime();
  const nowDayStart = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
  const dayDiff = Math.round((nowDayStart - msgDayStart) / 86_400_000);

  if (dayDiff === 0) return 'Today';
  if (dayDiff === 1) return 'Yesterday';

  const monthName = msgDate.toLocaleDateString('en-US', { month: 'long' });
  const dayNum = msgDate.getDate();
  return `${monthName} ${dayNum}${getOrdinalSuffix(dayNum)}`;
};

const formatDuration = (secs: number): string => {
  const safe = Math.max(0, Math.round(secs));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const isHexDark = (hex: string): boolean => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getMessagePreviewText = (msg?: WAMessage): string => {
  if (!msg) return 'No messages yet';
  if (msg.toolAttachment?.kind === 'audio') {
    return `🎤 Voice message (${formatDuration(msg.toolAttachment.durationSec || 0)})`;
  }
  if (msg.toolAttachment?.kind === 'video_call') {
    return `📹 Video call`;
  }
  if (msg.toolAttachment?.kind === 'video_edit') {
    return `🎬 Video (${formatDuration(msg.toolAttachment.durationSec || 0)})`;
  }
  if (msg.type === 'image') {
    const count = msg.mediaIds?.length || (msg.mediaId ? 1 : 0);
    const label = count > 1 ? `📷 ${count} Photos` : '📷 Photo';
    return msg.text ? `${label}: ${msg.text}` : label;
  }
  if (msg.type === 'audio') return `🎤 Voice message (${formatDuration(msg.durationSec || 0)})`;
  return msg.text || '';
};

const seedInitialContacts = (): WAContact[] => {
  const simNow = getSimulatedTime();
  return [
    {
      id: 'wa_c_1',
      name: 'Elena Vance',
      phone: '+1 (415) 890-2314',
      isFavorite: true,
      isGroup: false,
      unreadCount: 2,
      lastSeen: 'online',
      createdAt: simNow - 3600000,
    },
    {
      id: 'wa_c_2',
      name: 'Product Launch Group',
      phone: 'Group · 3 members',
      isFavorite: false,
      isGroup: true,
      memberIds: ['wa_c_1', 'wa_c_3'],
      unreadCount: 4,
      lastSeen: 'tap here for group info',
      createdAt: simNow - 7200000,
    },
    {
      id: 'wa_c_3',
      name: 'Marcus Sterling',
      phone: '+41 44 580 12 90',
      isFavorite: true,
      isGroup: false,
      unreadCount: 0,
      lastSeen: 'last seen today at 2:14 PM',
      createdAt: simNow - 86400000,
    },
  ];
};

const seedInitialMessages = (): Record<string, WAMessage[]> => {
  const simNow = getSimulatedTime();
  return {
    wa_c_1: [
      {
        id: 'wa_m_1',
        contactId: 'wa_c_1',
        sender: 'contact',
        type: 'text',
        text: 'Hey! Just landed in Zurich. Are we still on for the call later?',
        timestamp: formatMessageTime(new Date(simNow - 3500000)),
        createdAt: simNow - 3500000,
        status: 'double-blue',
      },
      {
        id: 'wa_m_2',
        contactId: 'wa_c_1',
        sender: 'user',
        type: 'text',
        text: 'Welcome! Yes, give me 15 minutes and I will ping you.',
        timestamp: formatMessageTime(new Date(simNow - 3400000)),
        createdAt: simNow - 3400000,
        status: 'double-blue',
      },
      {
        id: 'wa_m_3',
        contactId: 'wa_c_1',
        sender: 'contact',
        type: 'text',
        text: 'Perfect, send over the updated wireframe whenever you have it 👍',
        timestamp: formatMessageTime(new Date(simNow - 3300000)),
        createdAt: simNow - 3300000,
        status: 'double-blue',
      },
      {
        id: 'wa_m_4',
        contactId: 'wa_c_1',
        sender: 'contact',
        type: 'text',
        text: 'Also let me know if you need the Swiss vault confirmation number.',
        timestamp: formatMessageTime(new Date(simNow - 3200000)),
        createdAt: simNow - 3200000,
        status: 'double-blue',
      },
    ],
    wa_c_2: [
      {
        id: 'wa_m_20',
        contactId: 'wa_c_2',
        sender: 'contact',
        type: 'text',
        text: 'Liam: QA signed off on build 4.2. Ready for rollout!',
        timestamp: formatMessageTime(new Date(simNow - 7000000)),
        createdAt: simNow - 7000000,
        status: 'double-blue',
      },
      {
        id: 'wa_m_21',
        contactId: 'wa_c_2',
        sender: 'contact',
        type: 'text',
        text: 'Maya: Deployment pipeline is green across all regions.',
        timestamp: formatMessageTime(new Date(simNow - 6900000)),
        createdAt: simNow - 6900000,
        status: 'double-blue',
      },
    ],
    wa_c_3: [
      {
        id: 'wa_m_30',
        contactId: 'wa_c_3',
        sender: 'user',
        type: 'text',
        text: 'Transfer reference sent to your inbox.',
        timestamp: 'Yesterday',
        createdAt: simNow - 86400000,
        status: 'double-blue',
      },
    ],
  };
};

const WAAvatar: React.FC<{
  mediaId?: string;
  name: string;
  isGroup?: boolean;
  sizeClass?: string;
  textClass?: string;
}> = ({ mediaId, name, isGroup, sizeClass = 'w-11 h-11', textClass = 'text-sm' }) => {
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setImgFailed(false);
    if (!mediaId) {
      setImgUrl(null);
      return;
    }
    getWAMediaUrl(mediaId).then((url) => {
      if (active) setImgUrl(url);
    });
    return () => {
      active = false;
    };
  }, [mediaId]);

  if (imgUrl && !imgFailed) {
    return (
      <img
        src={imgUrl}
        alt={name}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 bg-zinc-700`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full shrink-0 flex items-center justify-center font-semibold text-white select-none ${
        isGroup
          ? 'bg-gradient-to-br from-teal-500 to-emerald-700'
          : 'bg-gradient-to-br from-emerald-500 to-teal-700'
      } ${textClass}`}
    >
      {isGroup ? <Users className="w-1/2 h-1/2" /> : getInitials(name)}
    </div>
  );
};

const WAPhotoBubble: React.FC<{
  mediaId?: string;
  mediaIds?: string[];
  onOpenFull?: (url: string, albumUrls?: string[], startIndex?: number) => void;
}> = ({ mediaId, mediaIds, onOpenFull }) => {
  const [urls, setUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const idsKey =
    mediaIds && mediaIds.length > 0 ? mediaIds.join('|') : mediaId || '';

  useEffect(() => {
    let active = true;
    const resolvedIds = idsKey ? idsKey.split('|').filter(Boolean) : [];
    if (resolvedIds.length === 0) {
      setUrls([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all(resolvedIds.map((id) => getWAMediaUrl(id))).then((loaded) => {
      if (!active) return;
      setUrls(loaded.filter((u): u is string => Boolean(u)));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [idsKey]);

  if (loading || urls.length === 0) {
    return (
      <div className="w-48 h-36 rounded-xl bg-black/15 flex items-center justify-center text-[11px] opacity-70">
        {loading ? 'Loading photo...' : 'Photo unavailable'}
      </div>
    );
  }

  if (urls.length === 1) {
    return (
      <img
        src={urls[0]}
        alt="Attachment"
        loading="lazy"
        decoding="async"
        onClick={(e) => {
          e.stopPropagation();
          onOpenFull?.(urls[0], urls, 0);
        }}
        className="w-52 max-h-56 rounded-xl object-cover cursor-pointer select-none"
        draggable={false}
      />
    );
  }

  if (urls.length === 2) {
    return (
      <div className="grid grid-cols-2 gap-1 w-56 rounded-xl overflow-hidden">
        {urls.map((u, idx) => (
          <img
            key={`${u}-${idx}`}
            src={u}
            alt={`Attachment ${idx + 1}`}
            loading="lazy"
            decoding="async"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFull?.(u, urls, idx);
            }}
            className="w-full h-32 object-cover cursor-pointer select-none bg-black/10"
            draggable={false}
          />
        ))}
      </div>
    );
  }

  if (urls.length === 3) {
    return (
      <div className="grid grid-cols-2 gap-1 w-56 rounded-xl overflow-hidden">
        <img
          src={urls[0]}
          alt="Attachment 1"
          loading="lazy"
          decoding="async"
          onClick={(e) => {
            e.stopPropagation();
            onOpenFull?.(urls[0], urls, 0);
          }}
          className="col-span-2 w-full h-28 object-cover cursor-pointer select-none bg-black/10"
          draggable={false}
        />
        {urls.slice(1, 3).map((u, idx) => (
          <img
            key={`${u}-${idx + 1}`}
            src={u}
            alt={`Attachment ${idx + 2}`}
            loading="lazy"
            decoding="async"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFull?.(u, urls, idx + 1);
            }}
            className="w-full h-24 object-cover cursor-pointer select-none bg-black/10"
            draggable={false}
          />
        ))}
      </div>
    );
  }

  // 4+ photos: WhatsApp-style 2x2 photo album grid with +N overflow badge
  const visible = urls.slice(0, 4);
  const extraCount = urls.length - 4;
  return (
    <div className="grid grid-cols-2 gap-1 w-56 rounded-xl overflow-hidden">
      {visible.map((u, idx) => {
        const isOverflowTile = idx === 3 && extraCount > 0;
        return (
          <div
            key={`${u}-${idx}`}
            onClick={(e) => {
              e.stopPropagation();
              onOpenFull?.(u, urls, idx);
            }}
            className="relative w-full h-[108px] cursor-pointer overflow-hidden bg-black/10"
          >
            <img
              src={u}
              alt={`Attachment ${idx + 1}`}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover select-none"
              draggable={false}
            />
            {isOverflowTile && (
              <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                <span className="text-white text-xl font-bold tracking-tight">
                  +{extraCount}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const WAVoiceNoteBubble: React.FC<{
  mediaId?: string;
  durationSec?: number;
  isOwn: boolean;
  darkText: boolean;
  avatarMediaId?: string;
  senderName: string;
}> = ({ mediaId, durationSec = 0, isOwn, darkText, avatarMediaId, senderName }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(durationSec);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    if (!mediaId) return;
    getWAMediaUrl(mediaId).then((u) => {
      if (active) setUrl(u);
    });
    return () => {
      active = false;
    };
  }, [mediaId]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio || !url) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const progressPct =
    totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  const waveHeights = [30, 60, 45, 85, 50, 90, 40, 70, 95, 55, 75, 45, 80, 35, 65, 50];

  return (
    <div className="flex items-center gap-2.5 min-w-[195px] py-0.5">
      {url && (
        <audio
          ref={audioRef}
          src={url}
          preload="metadata"
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (isFinite(d) && d > 0) setTotalDuration(d);
          }}
          onTimeUpdate={(e) => {
            setCurrentTime(e.currentTarget.currentTime);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
        />
      )}
      <button
        type="button"
        onClick={togglePlay}
        disabled={!url}
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-90 ${
          darkText
            ? 'bg-emerald-600 text-white'
            : isOwn
            ? 'bg-emerald-400 text-zinc-950'
            : 'bg-emerald-500 text-white'
        }`}
        aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
      >
        {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
      </button>

      <div className="flex-1 flex flex-col gap-1">
        <div className="flex items-center gap-[2px] h-5">
          {waveHeights.map((h, i) => {
            const filled = (i / waveHeights.length) * 100 <= progressPct;
            return (
              <div
                key={i}
                style={{ height: `${h}%` }}
                className={`w-[3px] rounded-full transition-colors ${
                  filled
                    ? darkText
                      ? 'bg-emerald-600'
                      : 'bg-emerald-400'
                    : darkText
                    ? 'bg-zinc-400/60'
                    : 'bg-white/35'
                }`}
              />
            );
          })}
        </div>
        <span className={`text-[10px] leading-none font-mono ${darkText ? 'text-zinc-600' : 'text-white/70'}`}>
          {formatDuration(isPlaying ? currentTime : totalDuration)}
        </span>
      </div>

      <div className="relative shrink-0">
        <WAAvatar mediaId={avatarMediaId} name={senderName} sizeClass="w-8 h-8" textClass="text-[10px]" />
        <span className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 flex items-center justify-center">
          <Mic className="w-2 h-2 text-white" />
        </span>
      </div>
    </div>
  );
};

const WAToolAudioWrapper: React.FC<{
  durationSec: number;
  avatarMediaId?: string;
  darkText: boolean;
  timeLabel: string;
  statusSlot?: React.ReactNode;
}> = ({ durationSec, avatarMediaId, darkText, timeLabel, statusSlot }) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!avatarMediaId) {
      setAvatarUrl(null);
      return;
    }
    getWAMediaUrl(avatarMediaId).then((url) => {
      if (active) setAvatarUrl(url);
    });
    return () => {
      active = false;
    };
  }, [avatarMediaId]);

  return (
    <ToolsWhatsAppAudioBubble
      durationSec={durationSec}
      avatarUrl={avatarUrl}
      darkText={darkText}
      timeLabel={timeLabel}
      statusSlot={statusSlot}
    />
  );
};

const loadContactsForAccount = (accId: string | null): WAContact[] => {
  if (!accId) return [];
  try {
    const scoped = localStorage.getItem(contactsKeyFor(accId));
    if (scoped !== null) return JSON.parse(scoped);
    if (accId === 'wa_acc_default') {
      const legacy = localStorage.getItem(LS_CONTACTS);
      if (legacy !== null) return JSON.parse(legacy);
      const seeded = seedInitialContacts();
      localStorage.setItem(contactsKeyFor(accId), JSON.stringify(seeded));
      localStorage.setItem(LS_CONTACTS, JSON.stringify(seeded));
      return seeded;
    }
  } catch {}
  return [];
};

const loadMessagesForAccount = (accId: string | null): Record<string, WAMessage[]> => {
  if (!accId) return {};
  try {
    const scoped = localStorage.getItem(messagesKeyFor(accId));
    if (scoped !== null) return JSON.parse(scoped);
    if (accId === 'wa_acc_default') {
      const legacyChats = localStorage.getItem(LS_WHATSAPP_CHATS);
      if (legacyChats !== null) return JSON.parse(legacyChats);
      const legacy = localStorage.getItem(LS_MESSAGES);
      if (legacy !== null) return JSON.parse(legacy);
      const seeded = seedInitialMessages();
      localStorage.setItem(messagesKeyFor(accId), JSON.stringify(seeded));
      localStorage.setItem(LS_MESSAGES, JSON.stringify(seeded));
      localStorage.setItem(LS_WHATSAPP_CHATS, JSON.stringify(seeded));
      return seeded;
    }
  } catch {}
  return {};
};

const loadDraftsForAccount = (accId: string | null): Record<string, string> => {
  if (!accId) return {};
  try {
    const raw = localStorage.getItem(draftsKeyFor(accId));
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
};

export const WhatsAppApp: React.FC<WhatsAppAppProps> = ({ systemTime, onTriggerNotification, addLog }) => {
  // Saved Accounts & Active Account State
  const [accounts, setAccounts] = useState<WAAccount[]>(() => {
    try {
      const raw = localStorage.getItem(LS_ACCOUNTS);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    // Migrate existing profile as the initial saved account
    let baseProfile: WAProfile = { name: 'You', phone: '+1 (555) 019-4820' };
    try {
      const rawProf = localStorage.getItem(LS_PROFILE);
      if (rawProf) baseProfile = JSON.parse(rawProf);
    } catch {}
    const initialAcc: WAAccount = {
      id: 'wa_acc_default',
      name: baseProfile.name || 'You',
      phone: baseProfile.phone || '+1 (555) 019-4820',
      avatarMediaId: baseProfile.avatarMediaId,
      createdAt: getSimulatedTime(),
    };
    localStorage.setItem(LS_ACCOUNTS, JSON.stringify([initialAcc]));
    localStorage.setItem(LS_ACTIVE_ACCOUNT, initialAcc.id);
    return [initialAcc];
  });

  const [activeAccountId, setActiveAccountId] = useState<string | null>(() => {
    try {
      const savedActive = localStorage.getItem(LS_ACTIVE_ACCOUNT);
      const rawAccounts = localStorage.getItem(LS_ACCOUNTS);
      const parsedAccounts: WAAccount[] = rawAccounts ? JSON.parse(rawAccounts) : [];
      if (savedActive && parsedAccounts.some((a) => a.id === savedActive)) {
        return savedActive;
      }
      if (parsedAccounts.length > 0) return parsedAccounts[0].id;
      if (rawAccounts !== null) return null;
    } catch {}
    return 'wa_acc_default';
  });

  const activeAccount = accounts.find((a) => a.id === activeAccountId) || null;
  const profile: WAProfile = activeAccount
    ? {
        name: activeAccount.name,
        phone: activeAccount.phone,
        avatarMediaId: activeAccount.avatarMediaId,
      }
    : { name: 'You', phone: '+1 (555) 019-4820' };

  // Core Persistent State (scoped per active account)
  const [contacts, setContacts] = useState<WAContact[]>(() =>
    loadContactsForAccount(activeAccountId)
  );

  const [messagesMap, setMessagesMap] = useState<Record<string, WAMessage[]>>(() =>
    loadMessagesForAccount(activeAccountId)
  );

  const [draftsMap, setDraftsMap] = useState<Record<string, string>>(() =>
    loadDraftsForAccount(activeAccountId)
  );

  const [settings, setSettings] = useState<WASettings>(() => {
    try {
      const raw = localStorage.getItem(LS_SETTINGS);
      if (raw) return JSON.parse(raw);
    } catch {}
    return {
      theme: 'dark',
      myBubbleColor: '#005C4B',
      contactBubbleColor: '#202C33',
    };
  });

  // Navigation & Filter State
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [activeMainTab, setActiveMainTab] = useState<'chats' | 'updates'>('chats');
  const [filter, setFilter] = useState<ChatFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Menus
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [showAddGroupModal, setShowAddGroupModal] = useState(false);
  const [showJoinGroupModal, setShowJoinGroupModal] = useState(false);
  const [showContactInfoModal, setShowContactInfoModal] = useState(false);
  const [showSaveMemberModal, setShowSaveMemberModal] = useState(false);
  const [confirmDeleteContact, setConfirmDeleteContact] = useState<WAContact | null>(null);
  const [showDotsMenu, setShowDotsMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [confirmDeleteAccountId, setConfirmDeleteAccountId] = useState<string | null>(null);
  const [isSpoofModalOpen, setIsSpoofModalOpen] = useState(false);
  const [spoofGroupSenderId, setSpoofGroupSenderId] = useState<string | null>(null);
  const [showMenuSpoofModal, setShowMenuSpoofModal] = useState(false);
  const [menuSpoofContactId, setMenuSpoofContactId] = useState<string | null>(null);
  const [menuSpoofGroupMemberId, setMenuSpoofGroupMemberId] = useState<string | null>(null);
  const [menuSpoofDraftText, setMenuSpoofDraftText] = useState('');
  const [showMenuSpoofEmojiPicker, setShowMenuSpoofEmojiPicker] = useState(false);
  const [isEditDeleteMode, setIsEditDeleteMode] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessageText, setEditingMessageText] = useState('');
  const [simNowMs, setSimNowMs] = useState<number>(() => getSimulatedTime());

  // WhatsApp Statuses State (auto-expires after 24 simulated hours)
  const [statuses, setStatuses] = useState<WAStatusItem[]>(() =>
    loadStatusesForAccount(activeAccountId, getSimulatedTime())
  );
  const [showMyStatusList, setShowMyStatusList] = useState(false);
  const [statusComposerState, setStatusComposerState] = useState<{
    targetMode: 'me' | 'contact';
    initialStep?: 'choose_type' | 'text' | 'media';
  } | null>(null);
  const [statusViewerState, setStatusViewerState] = useState<{
    ownerId: string;
    startStatusId?: string;
  } | null>(null);
  const [contactStatusActionModal, setContactStatusActionModal] = useState<
    'view' | 'like' | 'reply' | null
  >(null);
  const [confirmDeleteMessage, setConfirmDeleteMessage] = useState<{
    contactId: string;
    message: WAMessage;
  } | null>(null);
  const [pendingToolDispatch, setPendingToolDispatchState] = useState<ToolsPendingDispatch | null>(() => {
    const p = readPendingToolDispatch();
    return p && p.platform === 'WhatsApp' ? p : null;
  });
  const [toolSelectedContactIds, setToolSelectedContactIds] = useState<string[]>([]);

  useEffect(() => {
    const syncDispatch = () => {
      const p = readPendingToolDispatch();
      if (p && p.platform === 'WhatsApp') {
        setPendingToolDispatchState(p);
        setToolSelectedContactIds([]);
      } else {
        setPendingToolDispatchState(null);
      }
    };
    window.addEventListener(TOOLS_STATE_EVENT, syncDispatch);
    return () => window.removeEventListener(TOOLS_STATE_EVENT, syncDispatch);
  }, []);

  const [lightboxState, setLightboxState] = useState<{
    urls: string[];
    index: number;
  } | null>(null);
  const openLightbox = useCallback(
    (url: string, albumUrls?: string[], startIndex = 0) => {
      const list = albumUrls && albumUrls.length > 0 ? albumUrls : [url];
      const safeIndex = Math.max(0, Math.min(startIndex, list.length - 1));
      setLightboxState({ urls: list, index: safeIndex });
    },
    []
  );

  // Add Contact Form State
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [newContactAvatarFile, setNewContactAvatarFile] = useState<File | null>(null);
  const [newContactAvatarPreview, setNewContactAvatarPreview] = useState<string | null>(null);
  const [newContactIsFav, setNewContactIsFav] = useState(false);
  const [newContactIsGroup, setNewContactIsGroup] = useState(false);

  // Add Group Form State
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupMemberIds, setNewGroupMemberIds] = useState<string[]>([]);
  const [newGroupAvatarFile, setNewGroupAvatarFile] = useState<File | null>(null);
  const [newGroupAvatarPreview, setNewGroupAvatarPreview] = useState<string | null>(null);

  // Join Group Form State
  const [joinGroupName, setJoinGroupName] = useState('');
  const [joinGroupCode, setJoinGroupCode] = useState('');
  const [joinGroupMemberIds, setJoinGroupMemberIds] = useState<string[]>([]);
  const [joinGroupNonContacts, setJoinGroupNonContacts] = useState<WAGroupMember[]>([]);
  const [joinGroupNonContactInput, setJoinGroupNonContactInput] = useState('');
  const [showJoinAddMembers, setShowJoinAddMembers] = useState(false);
  const [joinMemberTab, setJoinMemberTab] = useState<'contacts' | 'non-contact'>('contacts');
  const [joinGroupAvatarFile, setJoinGroupAvatarFile] = useState<File | null>(null);
  const [joinGroupAvatarPreview, setJoinGroupAvatarPreview] = useState<string | null>(null);

  // Save Unsaved Group Member as Contact Form State
  const [saveMemberName, setSaveMemberName] = useState('');
  const [saveMemberPhone, setSaveMemberPhone] = useState('');
  const [saveMemberAvatarFile, setSaveMemberAvatarFile] = useState<File | null>(null);
  const [saveMemberAvatarPreview, setSaveMemberAvatarPreview] = useState<string | null>(null);

  // Contact Info Edit State (Name & Profile Picture ONLY; phone number is read-only)
  const [editContactName, setEditContactName] = useState('');
  const [editContactAvatarFile, setEditContactAvatarFile] = useState<File | null>(null);
  const [editContactAvatarPreview, setEditContactAvatarPreview] = useState<string | null>(null);

  // Add Account Form State
  const [newAccName, setNewAccName] = useState('');
  const [newAccPhone, setNewAccPhone] = useState('');
  const [newAccAvatarFile, setNewAccAvatarFile] = useState<File | null>(null);
  const [newAccAvatarPreview, setNewAccAvatarPreview] = useState<string | null>(null);

  // Profile Edit Form State
  const [editProfileName, setEditProfileName] = useState(profile.name);
  const [editProfilePhone, setEditProfilePhone] = useState(profile.phone);

  // Chat Input & Interaction State (User Side - synced directly with draftsMap)
  const draftText = activeContactId ? draftsMap[activeContactId] || '' : '';
  const setDraftText = useCallback(
    (updater: string | ((prev: string) => string)) => {
      if (!activeContactId) return;
      setDraftsMap((prev) => {
        const current = prev[activeContactId] || '';
        const nextVal = typeof updater === 'function' ? updater(current) : updater;
        const nextMap = { ...prev };
        if (nextVal.length > 0) {
          nextMap[activeContactId] = nextVal;
        } else {
          delete nextMap[activeContactId];
        }
        try {
          if (activeAccountId) {
            localStorage.setItem(draftsKeyFor(activeAccountId), JSON.stringify(nextMap));
          }
        } catch {}
        return nextMap;
      });
    },
    [activeContactId, activeAccountId]
  );

  const [replyingTo, setReplyingTo] = useState<WAReplyRef | null>(null);
  const [reactionTargetMsgId, setReactionTargetMsgId] = useState<string | null>(null);
  const [showExpandedReactionGrid, setShowExpandedReactionGrid] = useState(false);
  const [showUserEmojiPicker, setShowUserEmojiPicker] = useState(false);
  const [pendingUserImages, setPendingUserImages] = useState<
    Array<{ id: string; file: File; previewUrl: string }>
  >([]);
  const [isSendingImages, setIsSendingImages] = useState(false);
  const pendingImagesRef = useRef<Array<{ id: string; file: File; previewUrl: string }>>([]);

  useEffect(() => {
    pendingImagesRef.current = pendingUserImages;
  }, [pendingUserImages]);

  useEffect(() => {
    return () => {
      pendingImagesRef.current.forEach((item) => {
        try {
          URL.revokeObjectURL(item.previewUrl);
        } catch {}
      });
    };
  }, []);

  useEffect(() => {
    setPendingUserImages((prev) => {
      if (prev.length === 0) return prev;
      prev.forEach((item) => {
        try {
          URL.revokeObjectURL(item.previewUrl);
        } catch {}
      });
      return [];
    });
  }, [activeContactId, activeAccountId]);

  // Spoof Modal Input & Interaction State (Contact Side)
  const [spoofDraftText, setSpoofDraftText] = useState('');
  const [spoofReplyingTo, setSpoofReplyingTo] = useState<WAReplyRef | null>(null);
  const [showSpoofEmojiPicker, setShowSpoofEmojiPicker] = useState(false);
  const [isUltimateSpoofOpen, setIsUltimateSpoofOpen] = useState(false);
  const [ultimateSpoofInput, setUltimateSpoofInput] = useState('');
  const [ultimateSpoofError, setUltimateSpoofError] = useState<string | null>(null);

  // Recording State (shared cleanly with context tag: 'user' | 'spoof' | 'menu-spoof')
  const [recordingFor, setRecordingFor] = useState<'user' | 'spoof' | 'menu-spoof' | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStartRef = useRef<number>(0);
  const recordingTargetRef = useRef<'user' | 'spoof' | 'menu-spoof' | null>(null);
  const isStartingRecordingRef = useRef<boolean>(false);

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const lastTapRef = useRef<{ id: string; time: number } | null>(null);

  const contactLongPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contactPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const contactLongPressTriggeredRef = useRef<boolean>(false);

  const userPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const userFileInputRef = useRef<HTMLInputElement | null>(null);
  const { canShareRealFiles } = useHardwareState();
  const spoofPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const menuSpoofPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const spoofScrollRef = useRef<HTMLDivElement | null>(null);
  const menuSpoofScrollRef = useRef<HTMLDivElement | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LS_ACCOUNTS, JSON.stringify(accounts));
    } catch {}
  }, [accounts]);

  useEffect(() => {
    try {
      if (activeAccountId) {
        localStorage.setItem(LS_ACTIVE_ACCOUNT, activeAccountId);
      } else {
        localStorage.removeItem(LS_ACTIVE_ACCOUNT);
      }
    } catch {}
  }, [activeAccountId]);

  useEffect(() => {
    try {
      if (activeAccountId) {
        localStorage.setItem(contactsKeyFor(activeAccountId), JSON.stringify(contacts));
        void setHeavyItem(contactsKeyFor(activeAccountId), contacts).catch(() => {});
      }
      localStorage.setItem(LS_CONTACTS, JSON.stringify(contacts));
    } catch {}
  }, [contacts, activeAccountId]);

  useEffect(() => {
    try {
      if (activeAccountId) {
        localStorage.setItem(messagesKeyFor(activeAccountId), JSON.stringify(messagesMap));
        void setHeavyItem(messagesKeyFor(activeAccountId), messagesMap).catch(() => {});
      }
      localStorage.setItem(LS_MESSAGES, JSON.stringify(messagesMap));
      localStorage.setItem(LS_WHATSAPP_CHATS, JSON.stringify(messagesMap));
    } catch {}
  }, [messagesMap, activeAccountId]);

  // Reload & persist WhatsApp statuses per account, pruning expired (>24h) entries
  useEffect(() => {
    if (!activeAccountId) {
      setStatuses([]);
      return;
    }
    const now = getSimulatedTime();
    setStatuses(loadStatusesForAccount(activeAccountId, now));
    let cancelled = false;
    void loadStatusesFromIDB(activeAccountId, now).then((idbStatuses) => {
      if (cancelled || !idbStatuses || idbStatuses.length === 0) return;
      setStatuses((prev) => {
        if (prev.length >= idbStatuses.length) return prev;
        const existingIds = new Set(prev.map((s) => s.id));
        const missing = idbStatuses.filter((s) => s && !existingIds.has(s.id));
        return missing.length > 0 ? filterActiveStatuses([...prev, ...missing], now) : prev;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeAccountId]);

  useEffect(() => {
    if (!activeAccountId) return;
    saveStatusesForAccount(activeAccountId, statuses);
  }, [statuses, activeAccountId]);

  useEffect(() => {
    setStatuses((prev) => {
      const next = filterActiveStatuses(prev, simNowMs);
      return next.length === prev.length ? prev : next;
    });
  }, [simNowMs]);

  // Self-heal contacts & messages from IndexedDB mirror if localStorage was ever cleared/evicted
  useEffect(() => {
    if (!activeAccountId) return;
    let cancelled = false;
    void Promise.all([
      getHeavyItem<WAContact[]>(contactsKeyFor(activeAccountId)),
      getHeavyItem<Record<string, WAMessage[]>>(messagesKeyFor(activeAccountId)),
    ]).then(([idbContacts, idbMessages]) => {
      if (cancelled) return;
      if (Array.isArray(idbContacts) && idbContacts.length > 0) {
        setContacts((prev) => {
          if (prev.length >= idbContacts.length) return prev;
          const existingIds = new Set(prev.map((c) => c.id));
          const missing = idbContacts.filter((c) => c && !existingIds.has(c.id));
          return missing.length > 0 ? [...prev, ...missing] : prev;
        });
      }
      if (idbMessages && typeof idbMessages === 'object') {
        setMessagesMap((prev) => {
          let changed = false;
          const merged: Record<string, WAMessage[]> = { ...prev };
          for (const [cid, list] of Object.entries(idbMessages)) {
            if (!Array.isArray(list) || list.length === 0) continue;
            const cur = merged[cid] || [];
            if (cur.length === 0) {
              merged[cid] = list;
              changed = true;
            }
          }
          return changed ? merged : prev;
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeAccountId]);

  useEffect(() => {
    const syncSimTime = () => {
      const next = getSimulatedTime();
      setSimNowMs((prev) =>
        Math.floor(prev / 60000) === Math.floor(next / 60000) ? prev : next
      );
    };
    const forceSyncSimTime = () => setSimNowMs(getSimulatedTime());
    forceSyncSimTime();
    const timer = setInterval(syncSimTime, 30000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, forceSyncSimTime);
    window.addEventListener('storage', forceSyncSimTime);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, forceSyncSimTime);
      window.removeEventListener('storage', forceSyncSimTime);
    };
  }, []);

  useEffect(() => {
    try {
      if (activeAccountId) {
        localStorage.setItem(draftsKeyFor(activeAccountId), JSON.stringify(draftsMap));
      }
    } catch {}
  }, [draftsMap, activeAccountId]);

  useEffect(() => {
    const syncExternalWhatsAppData = () => {
      if (!activeAccountId) return;
      try {
        const storedContacts = loadContactsForAccount(activeAccountId);
        const storedMessages = loadMessagesForAccount(activeAccountId);
        setContacts((prev) =>
          JSON.stringify(prev) === JSON.stringify(storedContacts) ? prev : storedContacts
        );
        setMessagesMap((prev) =>
          JSON.stringify(prev) === JSON.stringify(storedMessages) ? prev : storedMessages
        );
      } catch {}
    };
    window.addEventListener('whatsapp_external_update', syncExternalWhatsAppData);
    window.addEventListener('storage', syncExternalWhatsAppData);
    return () => {
      window.removeEventListener('whatsapp_external_update', syncExternalWhatsAppData);
      window.removeEventListener('storage', syncExternalWhatsAppData);
    };
  }, [activeAccountId]);

  useEffect(() => {
    try {
      if (activeAccount) {
        localStorage.setItem(
          LS_PROFILE,
          JSON.stringify({
            name: activeAccount.name,
            phone: activeAccount.phone,
            avatarMediaId: activeAccount.avatarMediaId,
          })
        );
      } else {
        localStorage.removeItem(LS_PROFILE);
      }
      window.dispatchEvent(new Event('whatsapp_profile_updated'));
    } catch {}
  }, [activeAccount]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
      localStorage.setItem(LS_THEME, settings.theme);
      window.dispatchEvent(new CustomEvent('whatsapp_theme_changed', { detail: { theme: settings.theme } }));
    } catch {}
  }, [settings]);

  // Notice auto-dismiss
  useEffect(() => {
    if (!inlineNotice) return;
    const t = setTimeout(() => setInlineNotice(null), 3500);
    return () => clearTimeout(t);
  }, [inlineNotice]);

  // Clean up any recording stream / timers on unmount
  useEffect(() => {
    return () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (contactLongPressTimerRef.current) clearTimeout(contactLongPressTimerRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const isDark = settings.theme === 'dark';
  const activeContact = contacts.find((c) => c.id === activeContactId) || null;
  const activeMessages = activeContactId ? messagesMap[activeContactId] || [] : [];

  // Auto scroll chat
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [activeContactId, activeMessages.length]);

  useEffect(() => {
    if (isSpoofModalOpen && spoofScrollRef.current) {
      spoofScrollRef.current.scrollTop = spoofScrollRef.current.scrollHeight;
    }
  }, [isSpoofModalOpen, activeMessages.length]);

  const menuSpoofMsgCount = menuSpoofContactId ? (messagesMap[menuSpoofContactId]?.length || 0) : 0;
  useEffect(() => {
    if (showMenuSpoofModal && menuSpoofContactId && menuSpoofScrollRef.current) {
      menuSpoofScrollRef.current.scrollTop = menuSpoofScrollRef.current.scrollHeight;
    }
  }, [showMenuSpoofModal, menuSpoofContactId, menuSpoofMsgCount]);

  // Calculate unread count of *other* chats for Back button "< N"
  const otherUnreadTotal = contacts.reduce((sum, c) => {
    if (c.id === activeContactId) return sum;
    return sum + (c.unreadCount || 0);
  }, 0);

  const totalUnreadChats = contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
  const activeStatuses = filterActiveStatuses(statuses, simNowMs);
  const hasUnviewedContactStatus = contacts.some(
    (c) => !c.isGroup && getOwnerStatusRingState(activeStatuses, c.id, simNowMs) === 'unviewed'
  );

  // Saved non-group contacts (excludes unsaved group members until saved)
  const savedContacts = contacts.filter((c) => !c.isGroup && !c.isUnsavedMember);

  // Resolve members of a group (combines saved contacts + non-contact members in order)
  const getGroupMembers = useCallback(
    (group: WAContact | null | undefined): WAResolvedGroupMember[] => {
      const allNonGroups = contacts.filter((c) => !c.isGroup);
      const savedOnly = allNonGroups.filter((c) => !c.isUnsavedMember);
      if (!group || !group.isGroup) {
        return savedOnly.map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          avatarMediaId: c.avatarMediaId,
          isSavedContact: true,
        }));
      }

      const result: WAResolvedGroupMember[] = [];
      const seenIds = new Set<string>();

      if (group.memberIds && group.memberIds.length > 0) {
        group.memberIds.forEach((mid) => {
          const match = allNonGroups.find((c) => c.id === mid);
          if (match && !seenIds.has(match.id)) {
            seenIds.add(match.id);
            result.push({
              id: match.id,
              name: match.name,
              phone: match.phone,
              avatarMediaId: match.avatarMediaId,
              isSavedContact: !match.isUnsavedMember,
            });
          }
        });
      }

      if (group.nonContactMembers && group.nonContactMembers.length > 0) {
        group.nonContactMembers.forEach((nm) => {
          if (seenIds.has(nm.id)) return;
          seenIds.add(nm.id);
          const live = allNonGroups.find((c) => c.id === nm.id);
          if (live) {
            result.push({
              id: live.id,
              name: live.name,
              phone: live.phone,
              avatarMediaId: live.avatarMediaId,
              isSavedContact: !live.isUnsavedMember,
            });
          } else {
            result.push({
              id: nm.id,
              name: nm.name,
              phone: nm.phone || 'Not in contacts',
              avatarMediaId: nm.avatarMediaId,
              isSavedContact: false,
            });
          }
        });
      }

      const hasExplicitLists =
        (group.memberIds && group.memberIds.length > 0) ||
        (group.nonContactMembers && group.nonContactMembers.length > 0);

      if (!hasExplicitLists) {
        return savedOnly.map((c) => ({
          id: c.id,
          name: c.name,
          phone: c.phone,
          avatarMediaId: c.avatarMediaId,
          isSavedContact: true,
        }));
      }

      return result;
    },
    [contacts]
  );

  // Mark user's sent messages as read (double-blue) immediately when tapping Spoof
  const markUserMessagesRead = useCallback((targetContactId?: string | null) => {
    setMessagesMap((prev) => {
      if (targetContactId) {
        const list = prev[targetContactId] || [];
        const hasUnreadTicks = list.some((m) => m.sender === 'user' && m.status !== 'double-blue');
        if (!hasUnreadTicks) return prev;
        return {
          ...prev,
          [targetContactId]: list.map((m) =>
            m.sender === 'user' && m.status !== 'double-blue'
              ? { ...m, status: 'double-blue' as const }
              : m
          ),
        };
      }
      let changed = false;
      const next: Record<string, WAMessage[]> = {};
      Object.entries<WAMessage[]>(prev).forEach(([cid, list]) => {
        if (!Array.isArray(list)) {
          return;
        }
        const updatedList = list.map((m) => {
          if (m.sender === 'user' && m.status !== 'double-blue') {
            changed = true;
            return { ...m, status: 'double-blue' as const };
          }
          return m;
        });
        next[cid] = updatedList;
      });
      return changed ? next : prev;
    });
  }, []);

  // Open chat & clear its unread count
  const handleSelectContact = (contactId: string) => {
    setActiveContactId(contactId);
    setContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, unreadCount: 0 } : c))
    );
    setReplyingTo(null);
    setReactionTargetMsgId(null);
    setShowExpandedReactionGrid(false);
    setShowUserEmojiPicker(false);
    setIsEditDeleteMode(false);
    setEditingMessageId(null);
    setEditingMessageText('');
    setConfirmDeleteMessage(null);
    setShowContactInfoModal(false);
  };

  // Contact List 2-Second Long Press -> Delete Contact
  const clearContactLongPress = () => {
    if (contactLongPressTimerRef.current) {
      clearTimeout(contactLongPressTimerRef.current);
      contactLongPressTimerRef.current = null;
    }
    contactPressOriginRef.current = null;
  };

  const handleContactPointerDown = (
    contact: WAContact,
    clientX: number,
    clientY: number
  ) => {
    clearContactLongPress();
    contactLongPressTriggeredRef.current = false;
    contactPressOriginRef.current = { x: clientX, y: clientY };
    contactLongPressTimerRef.current = setTimeout(() => {
      contactLongPressTriggeredRef.current = true;
      contactLongPressTimerRef.current = null;
      setConfirmDeleteContact(contact);
    }, 2000);
  };

  const handleContactPointerMove = (clientX: number, clientY: number) => {
    if (!contactPressOriginRef.current || !contactLongPressTimerRef.current) return;
    const dx = Math.abs(clientX - contactPressOriginRef.current.x);
    const dy = Math.abs(clientY - contactPressOriginRef.current.y);
    if (dx > 12 || dy > 12) {
      clearContactLongPress();
    }
  };

  const handleConfirmDeleteContact = () => {
    if (!confirmDeleteContact) return;
    const target = confirmDeleteContact;
    const thread = messagesMap[target.id] || [];
    if (target.avatarMediaId) {
      deleteWAMedia(target.avatarMediaId).catch(() => {});
    }
    thread.forEach((m) => {
      const ids = new Set<string>();
      if (m.mediaId) ids.add(m.mediaId);
      if (m.mediaIds) m.mediaIds.forEach((id) => ids.add(id));
      ids.forEach((id) => deleteWAMedia(id).catch(() => {}));
    });

    setContacts((prev) =>
      prev
        .filter((c) => c.id !== target.id)
        .map((c) =>
          c.isGroup && c.memberIds?.includes(target.id)
            ? { ...c, memberIds: c.memberIds.filter((id) => id !== target.id) }
            : c
        )
    );
    setMessagesMap((prev) => {
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    setDraftsMap((prev) => {
      if (!(target.id in prev)) return prev;
      const next = { ...prev };
      delete next[target.id];
      return next;
    });
    if (activeContactId === target.id) {
      setActiveContactId(null);
    }
    setConfirmDeleteContact(null);
    setInlineNotice(`Deleted "${target.name}".`);
  };

  // Open a group member in 1-on-1 Chats (creates unsaved member chat if not yet a contact)
  const handleOpenGroupMemberChat = (
    member: WAResolvedGroupMember,
    sourceGroupId: string
  ) => {
    const existing = contacts.find((c) => c.id === member.id);
    if (!existing) {
      const unsavedChat: WAContact = {
        id: member.id,
        name: member.name,
        phone: member.phone && member.phone !== 'Not in contacts' ? member.phone : 'Not in contacts',
        avatarMediaId: member.avatarMediaId,
        isFavorite: false,
        isGroup: false,
        isUnsavedMember: true,
        sourceGroupId,
        unreadCount: 0,
        lastSeen: 'Not in your contacts',
        createdAt: getSimulatedTime(),
      };
      setContacts((prev) => [unsavedChat, ...prev]);
    }
    setShowContactInfoModal(false);
    setReplyingTo(null);
    setReactionTargetMsgId(null);
    setShowExpandedReactionGrid(false);
    setShowUserEmojiPicker(false);
    setIsEditDeleteMode(false);
    setEditingMessageId(null);
    setEditingMessageText('');
    setConfirmDeleteMessage(null);
    setActiveContactId(member.id);
    setContacts((prev) =>
      prev.map((c) => (c.id === member.id ? { ...c, unreadCount: 0 } : c))
    );
  };

  // Open Save Contact modal for an unsaved group member
  const openSaveMemberModal = (contact: WAContact) => {
    setSaveMemberName(contact.name);
    setSaveMemberPhone(
      contact.phone && contact.phone !== 'Not in contacts' ? contact.phone : ''
    );
    setSaveMemberAvatarFile(null);
    if (saveMemberAvatarPreview) URL.revokeObjectURL(saveMemberAvatarPreview);
    setSaveMemberAvatarPreview(null);
    setShowSaveMemberModal(true);
  };

  // Save unsaved group member -> promotes to full contact & syncs name, photo, and number into groups & messages
  const handleSaveUnsavedMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContact) return;
    const nextName = saveMemberName.trim() || activeContact.name;
    const nextPhone = saveMemberPhone.trim() || '+1 (555) 000-0000';
    let nextAvatarMediaId = activeContact.avatarMediaId;

    if (saveMemberAvatarFile) {
      try {
        const mediaId = `wa_av_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveWAMedia(mediaId, saveMemberAvatarFile);
        if (activeContact.avatarMediaId) {
          deleteWAMedia(activeContact.avatarMediaId).catch(() => {});
        }
        nextAvatarMediaId = mediaId;
      } catch {
        setInlineNotice('Failed to save profile picture.');
      }
    }

    const memberId = activeContact.id;

    setContacts((prev) =>
      prev.map((c) => {
        if (c.id === memberId) {
          return {
            ...c,
            name: nextName,
            phone: nextPhone,
            avatarMediaId: nextAvatarMediaId,
            isUnsavedMember: false,
            lastSeen: 'online',
          };
        }
        if (c.isGroup) {
          const inNonContact = c.nonContactMembers?.some((nm) => nm.id === memberId);
          const inMemberIds = c.memberIds?.includes(memberId);
          if (inNonContact || inMemberIds) {
            const nextNonContacts = (c.nonContactMembers || []).filter(
              (nm) => nm.id !== memberId
            );
            const nextMemberIds = inMemberIds
              ? c.memberIds || []
              : [...(c.memberIds || []), memberId];
            return {
              ...c,
              memberIds: nextMemberIds,
              nonContactMembers: nextNonContacts,
            };
          }
        }
        return c;
      })
    );

    // Sync sender name and avatar across all message threads (including groups)
    setMessagesMap((prev) => {
      let changed = false;
      const next: Record<string, WAMessage[]> = {};
      Object.entries<WAMessage[]>(prev).forEach(([cid, list]) => {
        if (!Array.isArray(list)) return;
        let listChanged = false;
        const updatedList = list.map((m) => {
          if (m.sender === 'contact' && m.senderContactId === memberId) {
            listChanged = true;
            changed = true;
            return {
              ...m,
              senderName: nextName,
              senderAvatarMediaId: nextAvatarMediaId,
            };
          }
          return m;
        });
        next[cid] = listChanged ? updatedList : list;
      });
      return changed ? next : prev;
    });

    setSaveMemberAvatarFile(null);
    if (saveMemberAvatarPreview) URL.revokeObjectURL(saveMemberAvatarPreview);
    setSaveMemberAvatarPreview(null);
    setShowSaveMemberModal(false);
    setInlineNotice(`Saved "${nextName}" to contacts.`);
  };

  // Contact Info Modal (Name & Profile Picture ONLY; number is read-only)
  const openContactInfoModal = (contact: WAContact) => {
    setEditContactName(contact.name);
    setEditContactAvatarFile(null);
    if (editContactAvatarPreview) URL.revokeObjectURL(editContactAvatarPreview);
    setEditContactAvatarPreview(null);
    setShowContactInfoModal(true);
  };

  const handleSaveContactInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContact) return;
    const nextName = editContactName.trim() || activeContact.name;
    let nextAvatarMediaId = activeContact.avatarMediaId;

    if (editContactAvatarFile) {
      try {
        const mediaId = `wa_av_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveWAMedia(mediaId, editContactAvatarFile);
        if (activeContact.avatarMediaId) {
          deleteWAMedia(activeContact.avatarMediaId).catch(() => {});
        }
        nextAvatarMediaId = mediaId;
      } catch {
        setInlineNotice('Failed to update profile picture.');
      }
    }

    setContacts((prev) =>
      prev.map((c) =>
        c.id === activeContact.id
          ? { ...c, name: nextName, avatarMediaId: nextAvatarMediaId }
          : c
      )
    );
    if (!activeContact.isGroup) {
      setMessagesMap((prev) => {
        let changed = false;
        const next: Record<string, WAMessage[]> = {};
        Object.entries<WAMessage[]>(prev).forEach(([cid, list]) => {
          if (!Array.isArray(list)) return;
          let listChanged = false;
          const updatedList = list.map((m) => {
            if (m.sender === 'contact' && m.senderContactId === activeContact.id) {
              listChanged = true;
              changed = true;
              return {
                ...m,
                senderName: nextName,
                senderAvatarMediaId: nextAvatarMediaId,
              };
            }
            return m;
          });
          next[cid] = listChanged ? updatedList : list;
        });
        return changed ? next : prev;
      });
    }
    setEditContactAvatarFile(null);
    if (editContactAvatarPreview) URL.revokeObjectURL(editContactAvatarPreview);
    setEditContactAvatarPreview(null);
    setShowContactInfoModal(false);
    setInlineNotice('Contact info updated.');
  };

  // Delete a specific message after user confirmation
  const handleConfirmDeleteMessage = () => {
    if (!confirmDeleteMessage) return;
    const { contactId, message } = confirmDeleteMessage;
    const mediaToRemove = new Set<string>();
    if (message.mediaId) mediaToRemove.add(message.mediaId);
    if (message.mediaIds) message.mediaIds.forEach((id) => mediaToRemove.add(id));
    mediaToRemove.forEach((id) => {
      deleteWAMedia(id).catch(() => {});
    });
    setMessagesMap((prev) => ({
      ...prev,
      [contactId]: (prev[contactId] || []).filter((m) => m.id !== message.id),
    }));
    setConfirmDeleteMessage(null);
  };

  // Save edited message text & mark as Edited in localStorage.whatsappChats
  const commitEditMessage = useCallback(
    (contactId: string, msgId: string) => {
      const nextText = editingMessageText.trim();
      setMessagesMap((prev) => {
        const list = prev[contactId] || [];
        let changed = false;
        const updatedList = list.map((m) => {
          if (m.id !== msgId) return m;
          const origText = (m.text || '').trim();
          if (!nextText || nextText === origText) return m;
          changed = true;
          return {
            ...m,
            text: nextText,
            isEdited: true,
          };
        });
        if (!changed) return prev;
        const nextMap = { ...prev, [contactId]: updatedList };
        try {
          if (activeAccountId) {
            localStorage.setItem(messagesKeyFor(activeAccountId), JSON.stringify(nextMap));
          }
          localStorage.setItem(LS_MESSAGES, JSON.stringify(nextMap));
          localStorage.setItem(LS_WHATSAPP_CHATS, JSON.stringify(nextMap));
        } catch {}
        return nextMap;
      });
      setEditingMessageId(null);
      setEditingMessageText('');
    },
    [editingMessageText, activeAccountId]
  );

  // Append a message cleanly & manage ticks / unread counts
  const appendMessage = useCallback(
    (
      contactId: string,
      sender: 'user' | 'contact',
      payload: {
        type: 'text' | 'image' | 'audio';
        text?: string;
        mediaId?: string;
        mediaIds?: string[];
        mimeType?: string;
        durationSec?: number;
        replyTo?: WAReplyRef | null;
        statusReply?: WAStatusReplyMeta;
        senderContactId?: string;
        senderName?: string;
        senderAvatarMediaId?: string;
        toolAttachment?: ToolsChatAttachment;
        fileAttachment?: FileAttachmentMeta;
      },
      options?: { markAsUnread?: boolean }
    ) => {
      const simNow = getSimulatedTime();
      const msgId = `wa_m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const newMsg: WAMessage = {
        id: msgId,
        contactId,
        sender,
        senderContactId: payload.senderContactId,
        senderName: payload.senderName,
        senderAvatarMediaId: payload.senderAvatarMediaId,
        type: payload.type,
        text: payload.text,
        mediaId: payload.mediaId,
        mediaIds: payload.mediaIds,
        mimeType: payload.mimeType,
        durationSec: payload.durationSec,
        timestamp: formatMessageTime(new Date(simNow)),
        createdAt: simNow,
        // User sent messages start as single grey tick and stay grey until Spoof opens
        status: sender === 'user' ? 'single' : 'double-blue',
        replyTo: payload.replyTo || undefined,
        ...(payload.statusReply ? { statusReply: payload.statusReply } : {}),
        ...(payload.toolAttachment ? { toolAttachment: payload.toolAttachment } : {}),
        ...(payload.fileAttachment ? { fileAttachment: payload.fileAttachment } : {}),
      };

      setMessagesMap((prev) => ({
        ...prev,
        [contactId]: [...(prev[contactId] || []), newMsg],
      }));

      // Increment unread count when spoofing from the 3-dots Spoof menu
      if (sender === 'contact' && options?.markAsUnread) {
        setContacts((prev) =>
          prev.map((c) =>
            c.id === contactId ? { ...c, unreadCount: (c.unreadCount || 0) + 1 } : c
          )
        );
      }

      // Transition user's single grey tick -> double grey tick after short delivery delay
      if (sender === 'user') {
        setTimeout(() => {
          setMessagesMap((prev) => {
            const list = prev[contactId];
            if (!list) return prev;
            return {
              ...prev,
              [contactId]: list.map((m) =>
                m.id === msgId && m.status === 'single'
                  ? { ...m, status: 'double-grey' }
                  : m
              ),
            };
          });
        }, 550);
      }

      // Log Lock Screen notification when contact sends a spoofed message
      if (sender === 'contact') {
        const contactObj = contacts.find((c) => c.id === contactId);
        const chatLabel = contactObj?.name || 'WhatsApp';
        const preview = getMessagePreviewText(newMsg);
        const formattedPreview =
          contactObj?.isGroup && payload.senderName
            ? `${payload.senderName}: ${preview}`
            : preview;
        pushSystemNotification({
          appName: 'WhatsApp',
          title: chatLabel,
          messagePreview: formattedPreview,
          createdAt: simNow,
        });
        addLog?.(`WhatsApp received message from ${payload.senderName || chatLabel}`);
      }
    },
    [contacts, addLog]
  );

  // Resolve current spoof sender metadata for group vs 1-on-1 spoof
  const getActiveSpoofSenderMeta = useCallback(
    (targetContact: WAContact | null, chosenMemberId: string | null) => {
      if (!targetContact || !targetContact.isGroup) return {};
      const members = getGroupMembers(targetContact);
      const member =
        members.find((m) => m.id === chosenMemberId) || members[0] || null;
      if (!member) return {};
      return {
        senderContactId: member.id,
        senderName: member.name,
        senderAvatarMediaId: member.avatarMediaId,
      };
    },
    [getGroupMembers]
  );

  // SECRET TRIGGER: Tap Voice Call icon -> turn all user's grey ticks to BLUE double ticks & open Full-Screen Spoof Modal
  const handleTriggerSpoofModal = () => {
    if (!activeContactId) return;
    markUserMessagesRead(activeContactId);
    if (activeContact?.isGroup) {
      const members = getGroupMembers(activeContact);
      setSpoofGroupSenderId(members[0]?.id || null);
    } else {
      setSpoofGroupSenderId(null);
    }
    setReactionTargetMsgId(null);
    setShowUserEmojiPicker(false);
    setSpoofReplyingTo(null);
    setShowSpoofEmojiPicker(false);
    setIsEditDeleteMode(false);
    setEditingMessageId(null);
    setEditingMessageText('');
    setIsSpoofModalOpen(true);
  };

  // Remove a staged image thumbnail before sending
  const handleRemovePendingImage = (id: string) => {
    setPendingUserImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        try {
          URL.revokeObjectURL(target.previewUrl);
        } catch {}
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  // Send User Text or Staged Multi-Image Album (with optional caption)
  const handleSendUserText = async () => {
    const trimmed = draftText.trim();
    if (!activeContactId || isSendingImages) return;

    if (pendingUserImages.length > 0) {
      const imagesToSend = [...pendingUserImages];
      setIsSendingImages(true);
      try {
        const savedIds = await Promise.all(
          imagesToSend.map(async (item, idx) => {
            const mediaId = `wa_img_${Date.now()}_${idx}_${Math.random()
              .toString(36)
              .slice(2, 7)}`;
            await saveWAMedia(mediaId, item.file);
            return mediaId;
          })
        );
        appendMessage(activeContactId, 'user', {
          type: 'image',
          mediaId: savedIds[0],
          mediaIds: savedIds.length > 1 ? savedIds : undefined,
          text: trimmed || undefined,
          mimeType: imagesToSend[0]?.file.type || 'image/jpeg',
          replyTo: replyingTo,
        });
        imagesToSend.forEach((item) => {
          try {
            URL.revokeObjectURL(item.previewUrl);
          } catch {}
        });
        setPendingUserImages([]);
        setDraftText('');
        setReplyingTo(null);
        setShowUserEmojiPicker(false);
      } catch {
        setInlineNotice('Failed to save photos to IndexedDB.');
      } finally {
        setIsSendingImages(false);
      }
      return;
    }

    if (!trimmed) return;
    appendMessage(activeContactId, 'user', {
      type: 'text',
      text: trimmed,
      replyTo: replyingTo,
    });
    setDraftText('');
    setReplyingTo(null);
    setShowUserEmojiPicker(false);
  };

  // Send Spoof Text (Contact side, inside active chat)
  const handleSendSpoofText = () => {
    const trimmed = spoofDraftText.trim();
    if (!trimmed || !activeContactId) return;
    const senderMeta = getActiveSpoofSenderMeta(activeContact, spoofGroupSenderId);
    appendMessage(activeContactId, 'contact', {
      type: 'text',
      text: trimmed,
      replyTo: spoofReplyingTo,
      ...senderMeta,
    });
    setSpoofDraftText('');
    setSpoofReplyingTo(null);
    setShowSpoofEmojiPicker(false);
  };

  // Batch Ultimate Spoof for WhatsApp Groups:
  // Format:
  // Group member
  // /Message/
  // Group member
  // /Message/
  const handleSubmitUltimateSpoof = () => {
    if (!activeContact || !activeContact.isGroup) return;
    const raw = ultimateSpoofInput.trim();
    if (!raw) {
      setUltimateSpoofError('Enter at least one group member and /Message/.');
      return;
    }

    const members = getGroupMembers(activeContact);
    if (members.length === 0) {
      const msg = 'This group has no members yet. Add members to the group first.';
      setUltimateSpoofError(msg);
      setInlineNotice(msg);
      onTriggerNotification?.('WhatsApp', activeContact.name, msg);
      return;
    }

    const normalizeBase = (name: string) =>
      name
        .trim()
        .replace(/^\d+\.\s*/, '')
        .replace(/\s*\([^)]*\)\s*$/, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();

    const getMemberAliases = (m: WAResolvedGroupMember): string[] => {
      const full = m.name.trim();
      const noIdx = full.replace(/^\d+\.\s*/, '').trim();
      const noRole = full.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const base = noIdx.replace(/\s*\([^)]*\)\s*$/, '').trim();
      const uniq = Array.from(new Set([full, noIdx, noRole, base].filter((x) => x.length > 0)));
      return uniq.sort((a, b) => b.length - a.length);
    };

    const matchGroupMemberExact = (candidate: string): WAResolvedGroupMember | null => {
      const needle = candidate.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!needle) return null;
      const needleBase = normalizeBase(candidate);

      for (const m of members) {
        if (m.name.trim().toLowerCase().replace(/\s+/g, ' ') === needle) return m;
      }
      for (const m of members) {
        const aliases = getMemberAliases(m).map((a) => a.toLowerCase().replace(/\s+/g, ' '));
        if (aliases.includes(needle) || (needleBase && aliases.includes(needleBase))) {
          return m;
        }
      }
      return null;
    };

    const parsedEntries: Array<{ member: WAResolvedGroupMember; text: string }> = [];
    const unknownNames: string[] = [];
    const missingMessages: string[] = [];
    const formatIssues: string[] = [];

    // Match blocks of: Group member (before first /) followed by /Message/
    // Closing slash must be followed by whitespace, comma, or end of string so slashes inside URLs (https://) stay intact.
    const blockRegex = /([^/]*?)\/([\s\S]*?)\/(?=\s|$|,)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = blockRegex.exec(raw)) !== null) {
      lastIndex = blockRegex.lastIndex;
      const senderCandidate = match[1].replace(/^[\s,]+/, '').trim();
      const messageBody = match[2].trim();

      if (!senderCandidate) {
        formatIssues.push('Missing group member name before /Message/.');
        continue;
      }

      const matched = matchGroupMemberExact(senderCandidate);
      if (!matched) {
        unknownNames.push(senderCandidate);
      } else if (!messageBody) {
        missingMessages.push(matched.name);
      } else {
        parsedEntries.push({ member: matched, text: messageBody });
      }
    }

    // Check any leftover tail after the last matched /Message/ block
    const tail = raw.slice(lastIndex).replace(/^[\s,]+/, '').trim();
    if (tail) {
      if (tail.includes('/')) {
        const beforeSlash = tail.slice(0, tail.indexOf('/')).trim();
        if (beforeSlash) {
          const matchedTail = matchGroupMemberExact(beforeSlash);
          if (!matchedTail) {
            unknownNames.push(beforeSlash);
          }
        }
        formatIssues.push('Make sure every message ends with "/".');
      } else {
        const matchedTail = matchGroupMemberExact(tail);
        if (!matchedTail) {
          unknownNames.push(tail);
        } else {
          missingMessages.push(matchedTail.name);
        }
      }
    }

    if (unknownNames.length > 0) {
      const uniqueUnknown = Array.from(new Set(unknownNames));
      const errorText =
        uniqueUnknown.length === 1
          ? `"${uniqueUnknown[0]}" is not a member of ${activeContact.name}.`
          : `Not in ${activeContact.name}: ${uniqueUnknown.map((n) => `"${n}"`).join(', ')}.`;
      setUltimateSpoofError(errorText);
      setInlineNotice(errorText);
      onTriggerNotification?.('WhatsApp', 'Ultimate Spoof', errorText);
      return;
    }

    if (formatIssues.length > 0) {
      const err = formatIssues[0];
      setUltimateSpoofError(err);
      setInlineNotice(err);
      return;
    }

    if (missingMessages.length > 0) {
      const err = `Add /Message/ after: ${Array.from(new Set(missingMessages)).join(', ')}.`;
      setUltimateSpoofError(err);
      return;
    }

    if (parsedEntries.length === 0) {
      setUltimateSpoofError('Use format:\nGroup member\n/Message/');
      return;
    }

    // All names verified as group members — send all messages in exact order!
    const baseSimNow = getSimulatedTime();
    const newMsgs: WAMessage[] = parsedEntries.map((entry, idx) => {
      const msgSimTime = baseSimNow + idx * 1000;
      return {
        id: `wa_uspoof_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        contactId: activeContact.id,
        sender: 'contact',
        senderContactId: entry.member.id,
        senderName: entry.member.name,
        senderAvatarMediaId: entry.member.avatarMediaId,
        type: 'text',
        text: entry.text,
        timestamp: formatMessageTime(new Date(msgSimTime)),
        createdAt: msgSimTime,
        status: 'double-blue',
      };
    });

    setMessagesMap((prev) => ({
      ...prev,
      [activeContact.id]: [...(prev[activeContact.id] || []), ...newMsgs],
    }));

    const lastEntry = parsedEntries[parsedEntries.length - 1];
    pushSystemNotification({
      appName: 'WhatsApp',
      title: activeContact.name,
      messagePreview: `${lastEntry.member.name}: ${lastEntry.text}`,
      createdAt: baseSimNow,
    });
    addLog?.(
      `WhatsApp Ultimate Spoof sent ${newMsgs.length} group message(s) in ${activeContact.name}`
    );

    setUltimateSpoofInput('');
    setUltimateSpoofError(null);
    setIsUltimateSpoofOpen(false);
    setInlineNotice(`Sent ${newMsgs.length} message${newMsgs.length === 1 ? '' : 's'} to ${activeContact.name}.`);
  };

  // Send Spoof Text from 3-Dots Menu (appears unread with incremented badge)
  const handleSendMenuSpoofText = () => {
    const trimmed = menuSpoofDraftText.trim();
    if (!trimmed || !menuSpoofContactId) return;
    const target = contacts.find((c) => c.id === menuSpoofContactId) || null;
    const senderMeta = getActiveSpoofSenderMeta(target, menuSpoofGroupMemberId);
    appendMessage(
      menuSpoofContactId,
      'contact',
      {
        type: 'text',
        text: trimmed,
        ...senderMeta,
      },
      { markAsUnread: true }
    );
    setMenuSpoofDraftText('');
    setShowMenuSpoofEmojiPicker(false);
  };

  // Photo Upload (User stages multi-image preview strip; Contact Spoof saves directly -> IndexedDB ONLY)
  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    sender: 'user' | 'contact',
    targetContactId?: string | null,
    markAsUnread?: boolean
  ) => {
    const selectedFiles: File[] = Array.from<File>(e.target.files || []).filter(
      (f) => f.type.startsWith('image/') || !f.type
    );
    e.target.value = '';
    const resolvedContactId = targetContactId ?? activeContactId;
    if (selectedFiles.length === 0 || !resolvedContactId) return;

    // For user side, stage selected photos in the preview strip so user can review/remove/caption before sending
    if (sender === 'user' && !markAsUnread) {
      const staged = selectedFiles.map((file, idx) => ({
        id: `wa_pending_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      setPendingUserImages((prev) => [...prev, ...staged]);
      setShowUserEmojiPicker(false);
      return;
    }

    const targetObj = contacts.find((c) => c.id === resolvedContactId) || null;
    const senderMeta =
      sender === 'contact'
        ? getActiveSpoofSenderMeta(
            targetObj,
            markAsUnread ? menuSpoofGroupMemberId : spoofGroupSenderId
          )
        : {};
    try {
      const savedIds = await Promise.all(
        selectedFiles.map(async (file, idx) => {
          const mediaId = `wa_img_${Date.now()}_${idx}_${Math.random()
            .toString(36)
            .slice(2, 7)}`;
          await saveWAMedia(mediaId, file);
          return mediaId;
        })
      );
      appendMessage(
        resolvedContactId,
        sender,
        {
          type: 'image',
          mediaId: savedIds[0],
          mediaIds: savedIds.length > 1 ? savedIds : undefined,
          mimeType: selectedFiles[0].type || 'image/jpeg',
          replyTo: markAsUnread
            ? undefined
            : sender === 'user'
            ? replyingTo
            : spoofReplyingTo,
          ...senderMeta,
        },
        markAsUnread ? { markAsUnread: true } : undefined
      );
      if (!markAsUnread) {
        if (sender === 'user') setReplyingTo(null);
        else setSpoofReplyingTo(null);
      }
    } catch {
      setInlineNotice('Failed to save photo to IndexedDB.');
    }
  };

  // Real Voice Note Recording via MediaRecorder API -> IndexedDB ONLY
  const stopVoiceRecording = useCallback(() => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {}
    } else {
      isStartingRecordingRef.current = false;
      setRecordingFor(null);
      setRecordingSeconds(0);
    }
  }, []);

  const startVoiceRecording = async (target: 'user' | 'spoof' | 'menu-spoof') => {
    const resolvedContactId = target === 'menu-spoof' ? menuSpoofContactId : activeContactId;
    if (!resolvedContactId || recordingTargetRef.current || isStartingRecordingRef.current) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setInlineNotice('Voice recording is not supported in this browser.');
      return;
    }

    isStartingRecordingRef.current = true;
    recordingTargetRef.current = target;
    setRecordingFor(target);
    setRecordingSeconds(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // If user released button while permission prompt was resolving
      if (recordingTargetRef.current !== target) {
        stream.getTracks().forEach((tr) => tr.stop());
        isStartingRecordingRef.current = false;
        setRecordingFor(null);
        return;
      }

      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      recordingStartRef.current = Date.now();

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const elapsedSec = Math.max(1, Math.round((Date.now() - recordingStartRef.current) / 1000));
        const chunks = audioChunksRef.current;
        const mime = recorder.mimeType || supportedMime || 'audio/webm';
        const blob = new Blob(chunks, { type: mime });

        // Stop tracks
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((tr) => tr.stop());
          mediaStreamRef.current = null;
        }
        mediaRecorderRef.current = null;
        audioChunksRef.current = [];
        const who = recordingTargetRef.current;
        recordingTargetRef.current = null;
        isStartingRecordingRef.current = false;
        setRecordingFor(null);
        setRecordingSeconds(0);

        if (blob.size < 120) {
          setInlineNotice('Hold microphone longer to record a voice note.');
          return;
        }

        try {
          const mediaId = `wa_aud_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
          await saveWAMedia(mediaId, blob);
          const isContactSender = who === 'spoof' || who === 'menu-spoof';
          const isMenuUnread = who === 'menu-spoof';
          const targetObj = contacts.find((c) => c.id === resolvedContactId) || null;
          const senderMeta = isContactSender
            ? getActiveSpoofSenderMeta(
                targetObj,
                isMenuUnread ? menuSpoofGroupMemberId : spoofGroupSenderId
              )
            : {};
          appendMessage(
            resolvedContactId,
            isContactSender ? 'contact' : 'user',
            {
              type: 'audio',
              mediaId,
              mimeType: mime,
              durationSec: elapsedSec,
              replyTo: isMenuUnread
                ? undefined
                : who === 'spoof'
                ? spoofReplyingTo
                : replyingTo,
              ...senderMeta,
            },
            isMenuUnread ? { markAsUnread: true } : undefined
          );
          if (who === 'spoof') setSpoofReplyingTo(null);
          else if (who === 'user') setReplyingTo(null);
        } catch {
          setInlineNotice('Failed to save voice note to IndexedDB.');
        }
      };

      recorder.start(100);
      isStartingRecordingRef.current = false;
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      recordingTargetRef.current = null;
      isStartingRecordingRef.current = false;
      setRecordingFor(null);
      setRecordingSeconds(0);
      setInlineNotice('Microphone permission denied or unavailable.');
    }
  };

  // Cancel recording cleanly if pointer released early while waiting for mic permission
  const handleMicRelease = () => {
    if (isStartingRecordingRef.current && !mediaRecorderRef.current) {
      recordingTargetRef.current = null;
      setRecordingFor(null);
      setRecordingSeconds(0);
      return;
    }
    stopVoiceRecording();
  };

  // Long Press (2000ms) for Reactions — ONLY on RECEIVER'S (sender === 'contact') messages!
  const clearMsgLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  const handleMsgPointerDown = (
    msg: WAMessage,
    clientX: number,
    clientY: number,
    allowReactions: boolean
  ) => {
    clearMsgLongPress();
    // STRICT REQUIREMENT: Long-pressing your own (user) message MUST do nothing!
    if (!allowReactions || msg.sender !== 'contact') return;
    pressOriginRef.current = { x: clientX, y: clientY };
    longPressTimerRef.current = setTimeout(() => {
      setReactionTargetMsgId(msg.id);
      setShowExpandedReactionGrid(false);
      longPressTimerRef.current = null;
    }, 2000);
  };

  const handleMsgPointerMove = (clientX: number, clientY: number) => {
    if (!pressOriginRef.current || !longPressTimerRef.current) return;
    const dx = Math.abs(clientX - pressOriginRef.current.x);
    const dy = Math.abs(clientY - pressOriginRef.current.y);
    if (dx > 12 || dy > 12) {
      clearMsgLongPress();
    }
  };

  const applyReaction = (msgId: string, emoji: string) => {
    if (!activeContactId) return;
    setMessagesMap((prev) => ({
      ...prev,
      [activeContactId]: (prev[activeContactId] || []).map((m) =>
        m.id === msgId
          ? { ...m, reaction: m.reaction === emoji ? undefined : emoji }
          : m
      ),
    }));
    setReactionTargetMsgId(null);
    setShowExpandedReactionGrid(false);
  };

  // Double-tap to Reply (works for both Chat View and Spoof Modal)
  const triggerReplyToMessage = (msg: WAMessage, mode: 'user' | 'spoof') => {
    const senderName =
      msg.sender === 'user'
        ? profile.name || 'You'
        : msg.senderName || activeContact?.name || 'Contact';
    const ref: WAReplyRef = {
      id: msg.id,
      senderName,
      preview: getMessagePreviewText(msg),
    };
    if (mode === 'spoof') setSpoofReplyingTo(ref);
    else setReplyingTo(ref);
  };

  const handleMessageTouchEndTap = (msg: WAMessage, mode: 'user' | 'spoof') => {
    clearMsgLongPress();
    const now = Date.now();
    if (lastTapRef.current && lastTapRef.current.id === msg.id && now - lastTapRef.current.time < 320) {
      lastTapRef.current = null;
      triggerReplyToMessage(msg, mode);
    } else {
      lastTapRef.current = { id: msg.id, time: now };
    }
  };

  // Add Contact Submit
  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newContactName.trim();
    if (!trimmedName) return;

    let avatarMediaId: string | undefined;
    if (newContactAvatarFile) {
      try {
        avatarMediaId = `wa_av_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveWAMedia(avatarMediaId, newContactAvatarFile);
      } catch {
        setInlineNotice('Could not save profile picture to IndexedDB.');
      }
    }

    const newContact: WAContact = {
      id: `wa_c_${Date.now()}`,
      name: trimmedName,
      phone: newContactPhone.trim() || '+1 (555) 000-0000',
      avatarMediaId,
      isFavorite: newContactIsFav,
      isGroup: newContactIsGroup,
      unreadCount: 0,
      lastSeen: newContactIsGroup ? 'tap here for group info' : 'online',
      createdAt: getSimulatedTime(),
    };

    setContacts((prev) => [newContact, ...prev]);
    setNewContactName('');
    setNewContactPhone('');
    setNewContactAvatarFile(null);
    if (newContactAvatarPreview) URL.revokeObjectURL(newContactAvatarPreview);
    setNewContactAvatarPreview(null);
    setNewContactIsFav(false);
    setNewContactIsGroup(false);
    setShowAddContact(false);
  };

  // Add Group Submit
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newGroupName.trim();
    if (!trimmedName) return;

    let avatarMediaId: string | undefined;
    if (newGroupAvatarFile) {
      try {
        avatarMediaId = `wa_grp_av_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveWAMedia(avatarMediaId, newGroupAvatarFile);
      } catch {
        setInlineNotice('Could not save group picture to IndexedDB.');
      }
    }

    const memberCount = newGroupMemberIds.length + 1;
    const newGroup: WAContact = {
      id: `wa_g_${Date.now()}`,
      name: trimmedName,
      phone: `Group · ${memberCount} member${memberCount === 1 ? '' : 's'}`,
      avatarMediaId,
      isFavorite: false,
      isGroup: true,
      memberIds: newGroupMemberIds,
      unreadCount: 0,
      lastSeen: 'tap here for group info',
      createdAt: getSimulatedTime(),
    };

    setContacts((prev) => [newGroup, ...prev]);
    setNewGroupName('');
    setNewGroupMemberIds([]);
    setNewGroupAvatarFile(null);
    if (newGroupAvatarPreview) URL.revokeObjectURL(newGroupAvatarPreview);
    setNewGroupAvatarPreview(null);
    setShowAddGroupModal(false);
    setInlineNotice(`Group "${newGroup.name}" created.`);
  };

  // Helper to append multi-line non-contact names into Join Group list
  const handleAddNonContactLines = () => {
    const lines = joinGroupNonContactInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) return;
    const now = Date.now();
    const additions: WAGroupMember[] = lines.map((name, idx) => ({
      id: `wa_nc_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      isContact: false,
    }));
    setJoinGroupNonContacts((prev) => [...prev, ...additions]);
    setJoinGroupNonContactInput('');
  };

  // Join Group Submit
  const handleJoinGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = joinGroupName.trim();
    if (!trimmedName) return;

    let avatarMediaId: string | undefined;
    if (joinGroupAvatarFile) {
      try {
        avatarMediaId = `wa_jgrp_av_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveWAMedia(avatarMediaId, joinGroupAvatarFile);
      } catch {
        setInlineNotice('Could not save group picture to IndexedDB.');
      }
    }

    // Automatically include any names still sitting in the non-contact textarea
    const pendingLines = joinGroupNonContactInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const now = Date.now();
    const pendingAdditions: WAGroupMember[] = pendingLines.map((name, idx) => ({
      id: `wa_nc_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      isContact: false,
    }));
    const finalNonContacts = [...joinGroupNonContacts, ...pendingAdditions];
    const finalContactIds = [...joinGroupMemberIds];
    const memberCount = finalContactIds.length + finalNonContacts.length + 1;

    const joinedGroup: WAContact = {
      id: `wa_g_${Date.now()}`,
      name: trimmedName,
      phone: `Group · ${memberCount} member${memberCount === 1 ? '' : 's'}`,
      avatarMediaId,
      isFavorite: false,
      isGroup: true,
      memberIds: finalContactIds,
      nonContactMembers: finalNonContacts,
      inviteCode: joinGroupCode.trim() || undefined,
      unreadCount: 0,
      lastSeen: 'tap here for group info',
      createdAt: getSimulatedTime(),
    };

    setContacts((prev) => [joinedGroup, ...prev]);
    setJoinGroupName('');
    setJoinGroupCode('');
    setJoinGroupMemberIds([]);
    setJoinGroupNonContacts([]);
    setJoinGroupNonContactInput('');
    setShowJoinAddMembers(false);
    setJoinMemberTab('contacts');
    setJoinGroupAvatarFile(null);
    if (joinGroupAvatarPreview) URL.revokeObjectURL(joinGroupAvatarPreview);
    setJoinGroupAvatarPreview(null);
    setShowJoinGroupModal(false);
    setInlineNotice(`Joined group "${joinedGroup.name}".`);
  };

  // Profile Pic Update -> IndexedDB
  const handleProfilePicChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeAccountId) return;
    try {
      const mediaId = `wa_me_${Date.now()}`;
      await saveWAMedia(mediaId, file);
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.id === activeAccountId ? { ...acc, avatarMediaId: mediaId } : acc
        )
      );
    } catch {
      setInlineNotice('Failed to save profile picture.');
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAccountId) return;
    const nextName = editProfileName.trim() || 'You';
    const nextPhone = editProfilePhone.trim() || '+1 (555) 019-4820';
    setAccounts((prev) => {
      const updated = prev.map((acc) =>
        acc.id === activeAccountId ? { ...acc, name: nextName, phone: nextPhone } : acc
      );
      try {
        localStorage.setItem(LS_ACCOUNTS, JSON.stringify(updated));
        const activeUpdated = updated.find((a) => a.id === activeAccountId);
        if (activeUpdated) {
          localStorage.setItem(
            LS_PROFILE,
            JSON.stringify({
              name: activeUpdated.name,
              phone: activeUpdated.phone,
              avatarMediaId: activeUpdated.avatarMediaId,
            })
          );
        }
        window.dispatchEvent(new Event('whatsapp_profile_updated'));
      } catch {}
      return updated;
    });
    setShowProfileModal(false);
    setInlineNotice('Profile updated.');
  };

  // Switch between saved accounts
  const handleSwitchAccount = (targetId: string) => {
    if (targetId === activeAccountId) {
      setShowAddAccountModal(false);
      return;
    }
    const target = accounts.find((a) => a.id === targetId);
    if (!target) return;

    // Persist current account's data before switching
    if (activeAccountId) {
      try {
        localStorage.setItem(contactsKeyFor(activeAccountId), JSON.stringify(contacts));
        localStorage.setItem(messagesKeyFor(activeAccountId), JSON.stringify(messagesMap));
        localStorage.setItem(draftsKeyFor(activeAccountId), JSON.stringify(draftsMap));
      } catch {}
    }

    setActiveContactId(null);
    setReplyingTo(null);
    setReactionTargetMsgId(null);
    setShowUserEmojiPicker(false);
    setIsSpoofModalOpen(false);
    setShowContactInfoModal(false);

    const nextContacts = loadContactsForAccount(targetId);
    const nextMessages = loadMessagesForAccount(targetId);
    const nextDrafts = loadDraftsForAccount(targetId);

    setActiveAccountId(targetId);
    setContacts(nextContacts);
    setMessagesMap(nextMessages);
    setDraftsMap(nextDrafts);
    setShowAddAccountModal(false);
    setInlineNotice(`Switched to ${target.name}`);
  };

  // Create & Switch to a New Account
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newAccName.trim();
    if (!trimmedName) return;

    let avatarMediaId: string | undefined;
    if (newAccAvatarFile) {
      try {
        avatarMediaId = `wa_acc_av_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        await saveWAMedia(avatarMediaId, newAccAvatarFile);
      } catch {
        setInlineNotice('Could not save account avatar to IndexedDB.');
      }
    }

    // Flush current active account before switching
    if (activeAccountId) {
      try {
        localStorage.setItem(contactsKeyFor(activeAccountId), JSON.stringify(contacts));
        localStorage.setItem(messagesKeyFor(activeAccountId), JSON.stringify(messagesMap));
        localStorage.setItem(draftsKeyFor(activeAccountId), JSON.stringify(draftsMap));
      } catch {}
    }

    const newAccount: WAAccount = {
      id: `wa_acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmedName,
      phone: newAccPhone.trim() || '+1 (555) 010-0000',
      avatarMediaId,
      createdAt: getSimulatedTime(),
    };

    try {
      localStorage.setItem(contactsKeyFor(newAccount.id), JSON.stringify([]));
      localStorage.setItem(messagesKeyFor(newAccount.id), JSON.stringify({}));
      localStorage.setItem(draftsKeyFor(newAccount.id), JSON.stringify({}));
    } catch {}

    setAccounts((prev) => [...prev, newAccount]);
    setActiveContactId(null);
    setReplyingTo(null);
    setReactionTargetMsgId(null);
    setShowUserEmojiPicker(false);
    setIsSpoofModalOpen(false);
    setShowContactInfoModal(false);
    setActiveAccountId(newAccount.id);
    setContacts([]);
    setMessagesMap({});
    setDraftsMap({});

    setNewAccName('');
    setNewAccPhone('');
    setNewAccAvatarFile(null);
    if (newAccAvatarPreview) URL.revokeObjectURL(newAccAvatarPreview);
    setNewAccAvatarPreview(null);
    setShowAddAccountModal(false);
    setInlineNotice(`Account "${newAccount.name}" added & active.`);
  };

  // Delete Any Saved Account (including IndexedDB & localStorage cleanup)
  const handleDeleteSavedAccount = async (targetId: string) => {
    const targetAcc = accounts.find((a) => a.id === targetId);
    if (!targetAcc) return;

    // Clean up IndexedDB media for the account
    const accContacts =
      targetId === activeAccountId ? contacts : loadContactsForAccount(targetId);
    const accMessages =
      targetId === activeAccountId ? messagesMap : loadMessagesForAccount(targetId);

    const mediaToDelete: string[] = [];
    if (targetAcc.avatarMediaId) mediaToDelete.push(targetAcc.avatarMediaId);
    accContacts.forEach((c) => {
      if (c.avatarMediaId) mediaToDelete.push(c.avatarMediaId);
    });
    Object.values<WAMessage[]>(accMessages).forEach((list) => {
      if (Array.isArray(list)) {
        list.forEach((m) => {
          if (m.mediaId) mediaToDelete.push(m.mediaId);
          if (m.mediaIds) m.mediaIds.forEach((id) => mediaToDelete.push(id));
        });
      }
    });
    mediaToDelete.forEach((id) => {
      deleteWAMedia(id).catch(() => {});
    });

    try {
      localStorage.removeItem(contactsKeyFor(targetId));
      localStorage.removeItem(messagesKeyFor(targetId));
      localStorage.removeItem(draftsKeyFor(targetId));
    } catch {}

    const remaining = accounts.filter((a) => a.id !== targetId);
    setAccounts(remaining);
    setConfirmDeleteAccountId(null);

    if (targetId === activeAccountId) {
      setActiveContactId(null);
      setReplyingTo(null);
      setReactionTargetMsgId(null);
      setIsSpoofModalOpen(false);
      setShowContactInfoModal(false);

      if (remaining.length > 0) {
        const nextAcc = remaining[0];
        setActiveAccountId(nextAcc.id);
        setContacts(loadContactsForAccount(nextAcc.id));
        setMessagesMap(loadMessagesForAccount(nextAcc.id));
        setDraftsMap(loadDraftsForAccount(nextAcc.id));
      } else {
        setActiveAccountId(null);
        setContacts([]);
        setMessagesMap({});
        setDraftsMap({});
        setShowDeleteAccountModal(false);
      }
    }

    setInlineNotice(`Deleted account "${targetAcc.name}".`);
  };

  // Filtered & Sorted Contact List (hide unsaved members until they have a DM message, unread, or draft)
  const filteredContacts = contacts
    .filter((c) => {
      if (c.isUnsavedMember) {
        const hasActivity =
          (messagesMap[c.id]?.length || 0) > 0 ||
          c.unreadCount > 0 ||
          Boolean(draftsMap[c.id]?.length);
        if (!hasActivity) return false;
      }
      if (filter === 'Unread' && !(c.unreadCount > 0)) return false;
      if (filter === 'Favorites' && !c.isFavorite) return false;
      if (filter === 'Groups' && !c.isGroup) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const lastMsg = (messagesMap[c.id] || []).slice(-1)[0];
        const preview = getMessagePreviewText(lastMsg).toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          preview.includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      const aLast = (messagesMap[a.id] || []).slice(-1)[0]?.createdAt ?? a.createdAt;
      const bLast = (messagesMap[b.id] || []).slice(-1)[0]?.createdAt ?? b.createdAt;
      return bLast - aLast;
    });

  // Render Read Receipt Ticks
  const renderStatusTicks = (status: WAMessage['status'], darkBubbleText: boolean) => {
    if (status === 'single') {
      return (
        <Check
          className={`w-3.5 h-3.5 shrink-0 ${darkBubbleText ? 'text-zinc-500' : 'text-white/60'}`}
          strokeWidth={2.3}
        />
      );
    }
    if (status === 'double-grey') {
      return (
        <CheckCheck
          className={`w-3.5 h-3.5 shrink-0 ${darkBubbleText ? 'text-zinc-500' : 'text-white/60'}`}
          strokeWidth={2.3}
        />
      );
    }
    return <CheckCheck className="w-3.5 h-3.5 shrink-0 text-[#34B7F1]" strokeWidth={2.4} />;
  };

  // Render Message Thread (shared between normal Chat View & Full-Screen Spoof Modal)
  const renderMessageBubbleList = (
    mode: 'user' | 'spoof',
    scrollContainerRef: React.RefObject<HTMLDivElement | null>
  ) => {
    const myColor =
      settings.myBubbleColor || (isDark ? '#005C4B' : '#D9FDD3');
    const contactColor =
      settings.contactBubbleColor || (isDark ? '#202C33' : '#FFFFFF');

    return (
      <div
        ref={scrollContainerRef}
        onClick={() => {
          if (reactionTargetMsgId) {
            setReactionTargetMsgId(null);
            setShowExpandedReactionGrid(false);
          }
        }}
        className={`flex-1 overflow-y-auto px-3 py-3 space-y-2.5 relative ${
          isDark
            ? 'bg-[#0B141A]'
            : 'bg-[#EFEAE2]'
        }`}
        style={{
          backgroundImage: isDark
            ? 'radial-gradient(rgba(255,255,255,0.03) 1px, transparent 0)'
            : 'radial-gradient(rgba(0,0,0,0.045) 1px, transparent 0)',
          backgroundSize: '18px 18px',
        }}
      >
        {/* Subtle date / encryption chip */}
        <div className="flex justify-center my-1">
          <span
            className={`text-[10px] px-2.5 py-1 rounded-lg text-center max-w-[85%] leading-snug ${
              isDark
                ? 'bg-[#182229] text-amber-200/80'
                : 'bg-[#FFF5C4] text-zinc-700 shadow-xs'
            }`}
          >
            {mode === 'spoof'
              ? `Spoof Mode active: Messages you send here arrive as ${activeContact?.name}. Double-tap any message to reply.`
              : 'Messages and calls are end-to-end encrypted. Double-tap to reply.'}
          </span>
        </div>

        {activeMessages.length === 0 && (
          <div className="py-12 text-center">
            <p className={`text-xs ${isDark ? 'text-zinc-500' : 'text-zinc-500'}`}>
              No messages yet. Say hello!
            </p>
          </div>
        )}

        {activeMessages.map((msg, idx) => {
          const isOwn = msg.sender === 'user';
          const bubbleBg = isOwn ? myColor : contactColor;
          const darkText = !isHexDark(bubbleBg);
          const isReactionOpen = mode === 'user' && reactionTargetMsgId === msg.id;
          const isEditingThisMsg = editingMessageId === msg.id;
          const currentDateKey = getDateKeyForTimestamp(msg.createdAt || simNowMs);
          const prevDateKey =
            idx > 0
              ? getDateKeyForTimestamp(activeMessages[idx - 1].createdAt || simNowMs)
              : null;
          const showDateSeparator = idx === 0 || currentDateKey !== prevDateKey;

          return (
            <React.Fragment key={msg.id}>
              {showDateSeparator && (
                <div className="relative z-10 flex justify-center my-1.5 pointer-events-none">
                  <span
                    className={`text-[10.5px] font-semibold px-3 py-1 rounded-full shadow-xs ${
                      isDark
                        ? 'bg-[#182229] text-zinc-300 border border-white/10'
                        : 'bg-zinc-200 text-zinc-700 border border-zinc-300/60'
                    }`}
                  >
                    {formatWhatsAppDateLabel(msg.createdAt || simNowMs, simNowMs)}
                  </span>
                </div>
              )}

              <div
                className={`chat-bubble-opt flex flex-col ${isOwn ? 'items-end' : 'items-start'} relative select-none`}
              >
                {/* Floating Emoji Reaction Bar (only on receiver's message after 2s long press) */}
                {isReactionOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className={`mb-1.5 z-30 rounded-2xl shadow-xl border px-2 py-1.5 flex flex-col gap-1.5 ${
                      isDark
                        ? 'bg-[#233138] border-white/10 text-white'
                        : 'bg-white border-zinc-200 text-zinc-900'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      {QUICK_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => applyReaction(msg.id, emoji)}
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-base hover:scale-110 active:scale-95 transition-transform ${
                            msg.reaction === emoji ? 'bg-emerald-500/25' : ''
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setShowExpandedReactionGrid((v) => !v)}
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                          isDark ? 'bg-white/10 text-zinc-200' : 'bg-zinc-100 text-zinc-700'
                        }`}
                        aria-label="More emojis"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {showExpandedReactionGrid && (
                      <div className="grid grid-cols-8 gap-1 pt-1 border-t border-black/10 dark:border-white/10">
                        {EXPANDED_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => applyReaction(msg.id, emoji)}
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm hover:bg-black/10 active:scale-90"
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div
                  className={`flex items-center gap-1.5 max-w-full ${
                    isOwn ? 'flex-row' : 'flex-row-reverse'
                  }`}
                >
                  {isEditDeleteMode && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingMessageId(msg.id);
                          setEditingMessageText(msg.text || '');
                        }}
                        aria-label="Edit message"
                        title="Edit message"
                        className="w-6 h-6 rounded-full bg-sky-500 hover:bg-sky-600 text-white flex items-center justify-center shadow-sm shrink-0 active:scale-90 transition-transform"
                      >
                        <Pencil className="w-3 h-3 stroke-[2.5]" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDeleteMessage({ contactId: msg.contactId, message: msg });
                        }}
                        aria-label="Delete message"
                        title="Delete message"
                        className="w-6 h-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-sm shrink-0 active:scale-90 transition-transform"
                      >
                        <X className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>
                    </div>
                  )}

                  <div
                    onDoubleClick={() => {
                      if (!isEditDeleteMode && !isEditingThisMsg) triggerReplyToMessage(msg, mode);
                    }}
                    onMouseDown={(e) =>
                      !isEditDeleteMode &&
                      !isEditingThisMsg &&
                      handleMsgPointerDown(msg, e.clientX, e.clientY, mode === 'user')
                    }
                    onMouseMove={(e) => handleMsgPointerMove(e.clientX, e.clientY)}
                    onMouseUp={clearMsgLongPress}
                    onMouseLeave={clearMsgLongPress}
                    onTouchStart={(e) => {
                      if (isEditDeleteMode || isEditingThisMsg) return;
                      const t = e.touches[0];
                      if (t) handleMsgPointerDown(msg, t.clientX, t.clientY, mode === 'user');
                    }}
                    onTouchMove={(e) => {
                      const t = e.touches[0];
                      if (t) handleMsgPointerMove(t.clientX, t.clientY);
                    }}
                    onTouchEnd={() => {
                      if (!isEditDeleteMode && !isEditingThisMsg) handleMessageTouchEndTap(msg, mode);
                    }}
                    onTouchCancel={clearMsgLongPress}
                    onContextMenu={(e) => e.preventDefault()}
                    style={{
                      backgroundColor:
                        msg.toolAttachment?.kind === 'video_edit' ? 'transparent' : bubbleBg,
                    }}
                    className={`relative max-w-[82%] ${
                      msg.toolAttachment?.kind === 'video_edit'
                        ? 'p-0 shadow-none'
                        : `px-2.5 py-1.5 shadow-xs ${
                            isOwn
                              ? 'rounded-2xl rounded-tr-xs'
                              : 'rounded-2xl rounded-tl-xs'
                          }`
                    } transition-transform active:scale-[0.99] ${
                      darkText ? 'text-zinc-900' : 'text-white'
                    } ${msg.reaction ? 'mb-2.5' : ''}`}
                  >
                    {/* Group Sender Attribution */}
                    {activeContact?.isGroup && !isOwn && (() => {
                      const liveSender = msg.senderContactId
                        ? contacts.find((c) => c.id === msg.senderContactId)
                        : undefined;
                      const displaySenderName = liveSender?.name || msg.senderName;
                      return displaySenderName ? (
                        <p className="text-[11px] font-bold text-emerald-500 leading-tight mb-0.5">
                          {displaySenderName}
                        </p>
                      ) : null;
                    })()}

                    {/* Status Reply Quoted Card (matches Screenshots 10, 11, 12) */}
                    {msg.statusReply && (
                      <WAStatusReplyBubbleCard
                        reply={msg.statusReply}
                        isOwnBubble={isOwn}
                        darkText={darkText}
                        onClick={() => {
                          const exists = activeStatuses.some(
                            (s) => s.id === msg.statusReply?.statusId
                          );
                          if (exists && msg.statusReply) {
                            setStatusViewerState({
                              ownerId: msg.statusReply.ownerId,
                              startStatusId: msg.statusReply.statusId,
                            });
                          }
                        }}
                      />
                    )}

                    {/* Quoted Reply Block */}
                    {msg.replyTo && (
                      <div
                        className={`mb-1.5 px-2 py-1 rounded-lg border-l-[3px] border-emerald-500 text-[11px] ${
                          darkText ? 'bg-black/8' : 'bg-black/20'
                        }`}
                      >
                        <p className="font-semibold text-emerald-500 leading-tight truncate">
                          {msg.replyTo.senderName}
                        </p>
                        <p
                          className={`truncate text-[10px] mt-0.5 ${
                            darkText ? 'text-zinc-700' : 'text-white/80'
                          }`}
                        >
                          {msg.replyTo.preview}
                        </p>
                      </div>
                    )}

                    {/* Body by Type or Inline Edit Textarea */}
                    {isEditingThisMsg ? (
                      <textarea
                        autoFocus
                        rows={Math.max(1, Math.min(5, editingMessageText.split('\n').length))}
                        value={editingMessageText}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setEditingMessageText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            commitEditMessage(msg.contactId, msg.id);
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            setEditingMessageId(null);
                            setEditingMessageText('');
                          }
                        }}
                        onBlur={() => commitEditMessage(msg.contactId, msg.id)}
                        className={`w-full min-w-[160px] rounded-lg px-2 py-1 text-[13px] leading-[1.35] border focus:outline-none resize-none ${
                          darkText
                            ? 'bg-white/85 text-zinc-900 border-sky-500'
                            : 'bg-black/35 text-white border-sky-400'
                        }`}
                      />
                    ) : (() => {
                      const matchedSite =
                        msg.type === 'text' && !msg.toolAttachment
                          ? matchToolsWebsiteInText(msg.text)
                          : null;
                      const customHandlesFooter = Boolean(msg.toolAttachment || matchedSite);
                      return (
                        <>
                          {msg.toolAttachment?.kind === 'audio' && (
                            <WAToolAudioWrapper
                              durationSec={msg.toolAttachment.durationSec}
                              avatarMediaId={
                                isOwn ? profile.avatarMediaId : activeContact?.avatarMediaId
                              }
                              darkText={darkText}
                              timeLabel={msg.timestamp}
                              statusSlot={isOwn ? renderStatusTicks(msg.status, darkText) : undefined}
                            />
                          )}

                          {msg.toolAttachment?.kind === 'video_call' && (
                            <ToolsWhatsAppVideoCallBubble
                              durationSec={msg.toolAttachment.durationSec}
                              timeLabel={msg.timestamp}
                              darkText={darkText}
                              statusSlot={isOwn ? renderStatusTicks(msg.status, darkText) : undefined}
                            />
                          )}

                          {msg.toolAttachment?.kind === 'video_edit' && (
                            <ToolsVideoEditBubble
                              pictureVaultKey={msg.toolAttachment.pictureVaultKey}
                              durationSec={msg.toolAttachment.durationSec}
                              timeLabel={msg.timestamp}
                              statusSlot={isOwn ? renderStatusTicks(msg.status, darkText) : undefined}
                            />
                          )}

                          {matchedSite && (
                            <ToolsWebsiteLinkPreviewBubble
                              matched={matchedSite}
                              timeLabel={msg.timestamp}
                              statusSlot={isOwn ? renderStatusTicks(msg.status, darkText) : undefined}
                              isOwn={isOwn}
                              darkText={darkText}
                              variant="whatsapp"
                            />
                          )}

                          {msg.fileAttachment && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openFileInFilesApp(msg.fileAttachment!);
                              }}
                              className={`mb-1 w-full min-w-[180px] p-2 rounded-xl border flex items-center gap-2 text-left transition cursor-pointer ${
                                darkText
                                  ? 'bg-black/5 hover:bg-black/10 border-black/10 text-zinc-900'
                                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                              }`}
                            >
                              <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center shrink-0">
                                <FileText className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold truncate">{msg.fileAttachment.name}</p>
                                <p className={`text-[9px] ${darkText ? 'text-zinc-500' : 'text-zinc-300'}`}>
                                  {formatFileSize(msg.fileAttachment.sizeBytes)} · Open in Files
                                </p>
                              </div>
                            </button>
                          )}

                          {msg.type === 'text' && !msg.toolAttachment && !matchedSite && !msg.fileAttachment && (
                            <p className="text-[13px] leading-[1.35] whitespace-pre-wrap break-words pr-1">
                              {msg.text}
                            </p>
                          )}

                          {msg.type === 'image' && (
                            <div className="pt-0.5 pb-1">
                              <WAPhotoBubble
                                mediaId={msg.mediaId}
                                mediaIds={msg.mediaIds}
                                onOpenFull={openLightbox}
                              />
                              {msg.text && (
                                <p className="text-[13px] leading-[1.35] whitespace-pre-wrap break-words pt-1">
                                  {msg.text}
                                </p>
                              )}
                            </div>
                          )}

                          {msg.type === 'audio' && (() => {
                            const liveSender = msg.senderContactId
                              ? contacts.find((c) => c.id === msg.senderContactId)
                              : undefined;
                            return (
                              <div>
                                <WAVoiceNoteBubble
                                  mediaId={msg.mediaId}
                                  durationSec={msg.durationSec}
                                  isOwn={isOwn}
                                  darkText={darkText}
                                  avatarMediaId={
                                    isOwn
                                      ? profile.avatarMediaId
                                      : liveSender?.avatarMediaId || msg.senderAvatarMediaId || activeContact?.avatarMediaId
                                  }
                                  senderName={
                                    isOwn
                                      ? profile.name
                                      : liveSender?.name || msg.senderName || activeContact?.name || 'Contact'
                                  }
                                />
                                {msg.text && (
                                  <p className="text-[13px] leading-[1.35] whitespace-pre-wrap break-words pt-1">
                                    {msg.text}
                                  </p>
                                )}
                              </div>
                            );
                          })()}

                          {/* Edited Label + Timestamp + Receipt Ticks */}
                          {!customHandlesFooter && (
                            <div className="flex items-center justify-end gap-1 mt-0.5 -mb-0.5">
                              {msg.isEdited && (
                                <span
                                  className={`text-[9px] italic leading-none ${
                                    darkText ? 'text-zinc-500' : 'text-white/65'
                                  }`}
                                >
                                  Edited
                                </span>
                              )}
                              <span
                                className={`text-[9.5px] leading-none ${
                                  darkText ? 'text-zinc-500' : 'text-white/65'
                                }`}
                              >
                                {msg.timestamp}
                              </span>
                              {isOwn && renderStatusTicks(msg.status, darkText)}
                            </div>
                          )}
                        </>
                      );
                    })()}

                    {/* Reaction Badge Pill */}
                    {msg.reaction && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (mode === 'user' && msg.sender === 'contact') {
                            applyReaction(msg.id, msg.reaction!);
                          }
                        }}
                        className={`absolute -bottom-3 ${
                          isOwn ? 'right-2' : 'left-2'
                        } px-1.5 py-0.5 rounded-full text-xs shadow-md border ${
                          isDark
                            ? 'bg-[#202C33] border-white/10'
                            : 'bg-white border-zinc-200'
                        }`}
                      >
                        {msg.reaction}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className={`h-full w-full flex flex-col relative overflow-hidden font-sans ${
        isDark ? 'bg-[#0B141A] text-white' : 'bg-white text-zinc-900'
      }`}
    >
      {/* Inline Non-Blocking Toast Notice */}
      {inlineNotice && (
        <div className="absolute top-14 inset-x-4 z-[90] bg-zinc-900/95 text-white text-[11px] font-medium px-3 py-2 rounded-xl shadow-lg border border-white/15 text-center">
          {inlineNotice}
        </div>
      )}

      {/* ==================== VIEW 0: NO SAVED ACCOUNTS ONBOARDING ==================== */}
      {!activeAccount && (
        <div className="flex-1 flex flex-col justify-center px-5 pt-12 pb-8 overflow-y-auto">
          <div
            className={`rounded-3xl p-5 border shadow-xl space-y-4 ${
              isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-zinc-50 border-zinc-200'
            }`}
          >
            <div className="text-center space-y-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-md mb-2">
                <UserPlus className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold">Welcome to WhatsApp</h2>
              <p className="text-[11px] text-zinc-400">
                Create an account to start messaging and managing contacts.
              </p>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-3">
              <div className="flex items-center gap-3">
                <label className="cursor-pointer relative">
                  {newAccAvatarPreview ? (
                    <img
                      src={newAccAvatarPreview}
                      alt="Account preview"
                      className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-dashed border-emerald-500 flex items-center justify-center text-emerald-500">
                      <Camera className="w-5 h-5" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setNewAccAvatarFile(f);
                      if (newAccAvatarPreview) URL.revokeObjectURL(newAccAvatarPreview);
                      setNewAccAvatarPreview(URL.createObjectURL(f));
                    }}
                  />
                </label>
                <div className="text-[11px] text-zinc-400">
                  <p className="font-semibold text-emerald-500">Account Photo (Optional)</p>
                  <p>Stored safely in IndexedDB</p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="e.g. Jordan Rivera"
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                    isDark ? 'bg-[#0B141A] border-white/10' : 'bg-white border-zinc-300'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={newAccPhone}
                  onChange={(e) => setNewAccPhone(e.target.value)}
                  placeholder="+1 (555) 019-4820"
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                    isDark ? 'bg-[#0B141A] border-white/10' : 'bg-white border-zinc-300'
                  }`}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-[0.98]"
              >
                Create Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== VIEW 1: MAIN CHATS LIST ==================== */}
      {activeAccount && !activeContact && activeMainTab === 'chats' && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Top Header (pt-12 clears Dynamic Island & status bar) */}
          <div
            className={`pt-12 px-4 pb-2.5 border-b ${
              isDark ? 'bg-[#0B141A] border-white/10' : 'bg-white border-zinc-200/80'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500 shrink-0">
                  WhatsApp
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddAccountModal(true)}
                  className={`text-[10.5px] font-medium px-2 py-0.5 rounded-full truncate max-w-[140px] ${
                    isDark ? 'bg-white/10 text-zinc-300 hover:bg-white/15' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                  title="Switch or Add Account"
                >
                  {activeAccount.name}
                </button>
              </div>

              {/* Top-Right: + (Add Menu) and 3-Dots Menu */}
              <div className="flex items-center gap-1.5 relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowDotsMenu(false);
                    setShowPlusMenu((v) => !v);
                  }}
                  aria-label="Add menu"
                  title="Add"
                  className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs active:scale-90 transition-transform"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </button>

                {/* Green + Action Dropdown: [Add group, Add contact, Join group] */}
                {showPlusMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowPlusMenu(false)}
                    />
                    <div
                      className={`absolute right-9 top-10 w-44 rounded-2xl shadow-2xl border py-1.5 z-50 ${
                        isDark
                          ? 'bg-[#202C33] border-white/10 text-white'
                          : 'bg-white border-zinc-200 text-zinc-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowPlusMenu(false);
                          setNewGroupName('');
                          setNewGroupMemberIds([]);
                          setNewGroupAvatarFile(null);
                          if (newGroupAvatarPreview) URL.revokeObjectURL(newGroupAvatarPreview);
                          setNewGroupAvatarPreview(null);
                          setShowAddGroupModal(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <Users className="w-4 h-4 text-emerald-500" />
                        Add group
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPlusMenu(false);
                          setShowAddContact(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <UserPlus className="w-4 h-4 text-emerald-500" />
                        Add contact
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPlusMenu(false);
                          setJoinGroupName('');
                          setJoinGroupCode('');
                          setJoinGroupMemberIds([]);
                          setJoinGroupNonContacts([]);
                          setJoinGroupNonContactInput('');
                          setShowJoinAddMembers(false);
                          setJoinMemberTab('contacts');
                          setJoinGroupAvatarFile(null);
                          if (joinGroupAvatarPreview) URL.revokeObjectURL(joinGroupAvatarPreview);
                          setJoinGroupAvatarPreview(null);
                          setShowJoinGroupModal(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <Link2 className="w-4 h-4 text-emerald-500" />
                        Join group
                      </button>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowPlusMenu(false);
                    setShowDotsMenu((v) => !v);
                  }}
                  aria-label="Menu"
                  title="Menu"
                  className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-90 transition-transform ${
                    isDark ? 'hover:bg-white/10 text-zinc-200' : 'hover:bg-zinc-100 text-zinc-700'
                  }`}
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {/* 3-Dots Dropdown Menu: [Profile, Settings, Add Account, Spoof, Delete Account] */}
                {showDotsMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowDotsMenu(false)}
                    />
                    <div
                      className={`absolute right-0 top-10 w-48 rounded-2xl shadow-2xl border py-1.5 z-50 ${
                        isDark
                          ? 'bg-[#202C33] border-white/10 text-white'
                          : 'bg-white border-zinc-200 text-zinc-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setShowDotsMenu(false);
                          setEditProfileName(profile.name);
                          setEditProfilePhone(profile.phone);
                          setShowProfileModal(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <User className="w-4 h-4 text-emerald-500" />
                        Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDotsMenu(false);
                          setShowSettingsModal(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <SettingsIcon className="w-4 h-4 text-emerald-500" />
                        Settings
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDotsMenu(false);
                          setShowAddAccountModal(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <UserPlus className="w-4 h-4 text-emerald-500" />
                        Add Account
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDotsMenu(false);
                          setMenuSpoofContactId(null);
                          setMenuSpoofGroupMemberId(null);
                          setMenuSpoofDraftText('');
                          setShowMenuSpoofEmojiPicker(false);
                          setShowMenuSpoofModal(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <ShieldAlert className="w-4 h-4 text-emerald-500" />
                        Spoof
                      </button>
                      <div className={`my-1 border-t ${isDark ? 'border-white/10' : 'border-zinc-200'}`} />
                      <button
                        type="button"
                        onClick={() => {
                          setShowDotsMenu(false);
                          setConfirmDeleteAccountId(null);
                          setShowDeleteAccountModal(true);
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 text-rose-500 ${
                          isDark ? 'hover:bg-rose-500/10' : 'hover:bg-rose-50'
                        }`}
                      >
                        <Trash2 className="w-4 h-4 text-rose-500" />
                        Delete Account
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            <h1 className="text-2xl font-bold tracking-tight mb-2.5">Chats</h1>

            {/* Search Input */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl mb-2.5 ${
                isDark ? 'bg-[#202C33] text-white' : 'bg-zinc-100 text-zinc-900'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask Meta AI or Search"
                className="bg-transparent text-xs w-full focus:outline-none placeholder:text-zinc-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-zinc-400 hover:text-zinc-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Chips: All, Unread, Favorites, Groups */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(['All', 'Unread', 'Favorites', 'Groups'] as ChatFilter[]).map((f) => {
                const active = filter === f;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                        : isDark
                        ? 'bg-[#202C33] text-zinc-300'
                        : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chats List */}
          <div className="flex-1 overflow-y-auto divide-y divide-black/5 dark:divide-white/5">
            {filteredContacts.length === 0 ? (
              <div className="py-16 px-6 text-center">
                <p className="text-xs text-zinc-400">
                  No chats match this filter. Tap + to add a contact.
                </p>
              </div>
            ) : (
              filteredContacts.map((c) => {
                const thread = messagesMap[c.id] || [];
                const lastMsg = thread[thread.length - 1];
                const savedDraft = draftsMap[c.id];
                const hasDraft = Boolean(savedDraft && savedDraft.length > 0);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (contactLongPressTriggeredRef.current) {
                        contactLongPressTriggeredRef.current = false;
                        return;
                      }
                      handleSelectContact(c.id);
                    }}
                    onMouseDown={(e) => handleContactPointerDown(c, e.clientX, e.clientY)}
                    onMouseMove={(e) => handleContactPointerMove(e.clientX, e.clientY)}
                    onMouseUp={clearContactLongPress}
                    onMouseLeave={clearContactLongPress}
                    onTouchStart={(e) => {
                      const t = e.touches[0];
                      if (t) handleContactPointerDown(c, t.clientX, t.clientY);
                    }}
                    onTouchMove={(e) => {
                      const t = e.touches[0];
                      if (t) handleContactPointerMove(t.clientX, t.clientY);
                    }}
                    onTouchEnd={clearContactLongPress}
                    onTouchCancel={clearContactLongPress}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors select-none ${
                      isDark ? 'hover:bg-white/5 active:bg-white/10' : 'hover:bg-zinc-50 active:bg-zinc-100'
                    }`}
                  >
                    {(() => {
                      const ringState = !c.isGroup
                        ? getOwnerStatusRingState(activeStatuses, c.id, simNowMs)
                        : 'none';
                      const ringClass =
                        ringState === 'unviewed'
                          ? 'p-[2px] rounded-full ring-2 ring-[#25D366]'
                          : ringState === 'viewed'
                          ? 'p-[2px] rounded-full ring-2 ring-zinc-500'
                          : '';
                      return (
                        <div
                          className={`shrink-0 ${ringClass}`}
                          onClick={
                            ringState !== 'none'
                              ? (e) => {
                                  e.stopPropagation();
                                  setStatusViewerState({ ownerId: c.id });
                                }
                              : undefined
                          }
                        >
                          <WAAvatar
                            mediaId={c.avatarMediaId}
                            name={c.name}
                            isGroup={c.isGroup}
                            sizeClass="w-12 h-12"
                          />
                        </div>
                      );
                    })()}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-[13.5px] font-semibold truncate">{c.name}</span>
                          {c.isFavorite && (
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                          )}
                        </div>
                        <span
                          className={`text-[10.5px] shrink-0 ${
                            c.unreadCount > 0 ? 'text-emerald-500 font-semibold' : 'text-zinc-400'
                          }`}
                        >
                          {lastMsg?.timestamp || 'New'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <div className="flex items-center gap-1 min-w-0 text-xs text-zinc-400">
                          {hasDraft ? (
                            <span className="truncate">
                              <span className="text-emerald-500 font-semibold">Draft: </span>
                              {savedDraft}
                            </span>
                          ) : (
                            <>
                              {lastMsg?.sender === 'user' &&
                                renderStatusTicks(lastMsg.status, !isDark)}
                              {lastMsg?.statusReply && (
                                <WAStatusRingIcon className="w-3 h-3 text-zinc-400 shrink-0" />
                              )}
                              <span className="truncate">
                                {c.isGroup && lastMsg?.sender === 'contact' && lastMsg.senderName
                                  ? `${lastMsg.senderName}: ${getMessagePreviewText(lastMsg)}`
                                  : getMessagePreviewText(lastMsg)}
                              </span>
                            </>
                          )}
                        </div>
                        {c.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <WAStatusBottomNav
            activeTab="chats"
            onSelectTab={setActiveMainTab}
            totalUnread={totalUnreadChats}
            hasUnviewedContactStatus={hasUnviewedContactStatus}
            isDark={isDark}
          />
        </div>
      )}

      {/* ==================== VIEW 1B: UPDATES (STATUS) TAB ==================== */}
      {activeAccount && !activeContact && activeMainTab === 'updates' && (
        <div className="flex-1 flex flex-col min-h-0">
          <WAStatusUpdatesTab
            isDark={isDark}
            myProfile={{
              name: activeAccount.name,
              avatarMediaId: activeAccount.avatarMediaId,
            }}
            contacts={contacts}
            statuses={activeStatuses}
            nowMs={simNowMs}
            onOpenMyStatusList={() => setShowMyStatusList(true)}
            onOpenAddMyStatus={() =>
              setStatusComposerState({ targetMode: 'me', initialStep: 'choose_type' })
            }
            onOpenAddContactStatus={() =>
              setStatusComposerState({ targetMode: 'contact', initialStep: 'choose_type' })
            }
            onViewOwnerStatuses={(ownerId, startStatusId) =>
              setStatusViewerState({ ownerId, startStatusId })
            }
            onOpenContactAction={(action) => setContactStatusActionModal(action)}
          />
          <WAStatusBottomNav
            activeTab="updates"
            onSelectTab={setActiveMainTab}
            totalUnread={totalUnreadChats}
            hasUnviewedContactStatus={hasUnviewedContactStatus}
            isDark={isDark}
          />
        </div>
      )}

      {/* ==================== VIEW 2: CHAT VIEW ==================== */}
      {activeContact && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Chat Header (pt-12 clears Dynamic Island & status bar) */}
          <div
            className={`pt-12 px-2.5 pb-2.5 border-b flex items-center justify-between gap-1.5 ${
              isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-[#F6F6F6] border-zinc-200'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {/* Back button with unread count e.g. "< 6" */}
              <button
                type="button"
                onClick={() => {
                  setActiveContactId(null);
                  setReplyingTo(null);
                  setReactionTargetMsgId(null);
                  setIsEditDeleteMode(false);
                  setEditingMessageId(null);
                  setEditingMessageText('');
                  setConfirmDeleteMessage(null);
                  setShowContactInfoModal(false);
                }}
                className="flex items-center text-emerald-500 font-medium text-sm pr-1 active:opacity-60 shrink-0"
                aria-label="Back to chats"
              >
                <ChevronLeft className="w-5 h-5 -mr-0.5" />
                {otherUnreadTotal > 0 && (
                  <span className="text-xs font-semibold tabular-nums">{otherUnreadTotal}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => openContactInfoModal(activeContact)}
                aria-label="Open Contact Info"
                className="flex items-center gap-2 min-w-0 flex-1 text-left active:opacity-75 transition-opacity"
              >
                <WAAvatar
                  mediaId={activeContact.avatarMediaId}
                  name={activeContact.name}
                  isGroup={activeContact.isGroup}
                  sizeClass="w-9 h-9"
                  textClass="text-xs"
                />

                <div className="min-w-0 flex-1">
                  <h2 className="text-[13.5px] font-semibold truncate leading-tight">
                    {activeContact.name}
                  </h2>
                  <p className="text-[10px] text-zinc-400 truncate leading-tight mt-0.5">
                    {isEditDeleteMode
                      ? 'Tap ✏️ to edit or × to delete messages'
                      : activeContact.isGroup
                      ? `tap here for group info · ${getGroupMembers(activeContact).length} members`
                      : activeContact.isUnsavedMember
                      ? 'Not in your contacts'
                      : activeContact.lastSeen || activeContact.phone}
                  </p>
                </div>
              </button>
            </div>

            {/* Header Call Actions */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsEditDeleteMode((v) => {
                    const next = !v;
                    if (!next) {
                      setEditingMessageId(null);
                      setEditingMessageText('');
                    }
                    return next;
                  });
                }}
                aria-label="Toggle Edit/Delete Messages Mode"
                title="Edit / Delete Messages"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  isEditDeleteMode
                    ? 'bg-sky-500 text-white shadow-sm'
                    : isDark
                    ? 'text-zinc-200 hover:bg-white/10'
                    : 'text-zinc-700 hover:bg-black/5'
                }`}
              >
                <Video className="w-4 h-4" />
              </button>

              {/* SECRET SPOOF TRIGGER: Voice Call Icon */}
              <button
                type="button"
                onClick={handleTriggerSpoofModal}
                aria-label="Voice Call"
                title="Voice Call"
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isDark ? 'text-zinc-200 hover:bg-white/10' : 'text-zinc-700 hover:bg-black/5'
                }`}
              >
                <Phone className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unsaved Group Member Action Bar -> Immediately shows "Save contact" */}
          {!activeContact.isGroup && activeContact.isUnsavedMember && (
            <div
              className={`px-3 py-2 border-b flex items-center justify-between gap-2 ${
                isDark
                  ? 'bg-[#182229] border-white/10 text-zinc-200'
                  : 'bg-zinc-50 border-zinc-200 text-zinc-700'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <UserPlus className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="text-[11px] truncate">
                  This member is not in your contacts
                </span>
              </div>
              <button
                type="button"
                onClick={() => openSaveMemberModal(activeContact)}
                className="px-3 py-1 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold shrink-0 shadow-xs active:scale-95 transition-transform"
              >
                Save contact
              </button>
            </div>
          )}

          {/* Messages Feed */}
          {renderMessageBubbleList('user', chatScrollRef)}

          {/* Replying-To Banner */}
          {replyingTo && (
            <div
              className={`px-3 py-2 border-t flex items-center justify-between gap-2 ${
                isDark ? 'bg-[#182229] border-white/10' : 'bg-zinc-100 border-zinc-200'
              }`}
            >
              <div className="min-w-0 flex-1 border-l-[3px] border-emerald-500 pl-2">
                <p className="text-[11px] font-semibold text-emerald-500 truncate">
                  Replying to {replyingTo.senderName}
                </p>
                <p className="text-[11px] text-zinc-400 truncate">{replyingTo.preview}</p>
              </div>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="p-1 text-zinc-400 hover:text-zinc-200"
                aria-label="Cancel reply"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Optional Quick Emoji Picker */}
          {showUserEmojiPicker && (
            <div
              className={`px-3 py-2 border-t grid grid-cols-8 gap-1.5 ${
                isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              {EXPANDED_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setDraftText((t) => t + emoji)}
                  className="h-8 rounded-lg text-base flex items-center justify-center hover:bg-black/10 active:scale-90"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* Staged Multi-Image Preview Strip */}
          {pendingUserImages.length > 0 && (
            <div
              className={`px-3 pt-2 pb-1.5 border-t ${
                isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-[#F6F6F6] border-zinc-200'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`text-[10.5px] font-semibold ${
                    isDark ? 'text-zinc-300' : 'text-zinc-600'
                  }`}
                >
                  {pendingUserImages.length}{' '}
                  {pendingUserImages.length === 1 ? 'photo' : 'photos'} selected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    pendingUserImages.forEach((item) => {
                      try {
                        URL.revokeObjectURL(item.previewUrl);
                      } catch {}
                    });
                    setPendingUserImages([]);
                  }}
                  className="text-[10.5px] font-semibold text-rose-500 active:opacity-70"
                >
                  Clear all
                </button>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                {pendingUserImages.map((item) => (
                  <div
                    key={item.id}
                    className="relative w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-black/15 bg-black/10"
                  >
                    <img
                      src={item.previewUrl}
                      alt="Selected preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePendingImage(item.id)}
                      aria-label="Remove photo"
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center active:scale-90"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => userPhotoInputRef.current?.click()}
                  aria-label="Add more photos"
                  className={`w-14 h-14 rounded-lg border border-dashed shrink-0 flex flex-col items-center justify-center gap-0.5 active:scale-95 ${
                    isDark
                      ? 'border-white/20 text-zinc-400 hover:bg-white/5'
                      : 'border-zinc-300 text-zinc-500 hover:bg-black/5'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-[9px] font-medium">Add</span>
                </button>
              </div>
            </div>
          )}

          {/* Bottom Input Bar */}
          <div
            className={`px-2.5 py-2 pb-5 border-t flex items-center gap-1.5 ${
              isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-[#F6F6F6] border-zinc-200'
            }`}
          >
            <input
              ref={userPhotoInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handlePhotoUpload(e, 'user')}
            />

            <button
              type="button"
              onClick={() => userPhotoInputRef.current?.click()}
              aria-label="Send Photo"
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                isDark ? 'text-zinc-300 hover:bg-white/10' : 'text-zinc-600 hover:bg-black/5'
              }`}
            >
              <Plus className="w-5 h-5" />
            </button>

            <div
              className={`flex-1 flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                isDark
                  ? 'bg-[#2A3942] border-white/5 text-white'
                  : 'bg-white border-zinc-300/70 text-zinc-900'
              }`}
            >
              {recordingFor === 'user' ? (
                <div className="flex-1 flex items-center gap-2 py-0.5 text-xs text-rose-500 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span>Recording {formatDuration(recordingSeconds)} (release to send)</span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowUserEmojiPicker((v) => !v)}
                    className="text-zinc-400 hover:text-emerald-500 shrink-0"
                    aria-label="Emoji"
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendUserText();
                      }
                    }}
                    placeholder={
                      pendingUserImages.length > 0 ? 'Add a caption...' : 'Message'
                    }
                    className="flex-1 bg-transparent text-xs focus:outline-none placeholder:text-zinc-400"
                  />
                  {canShareRealFiles && (
                    <>
                      <input
                        ref={userFileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []) as File[];
                          if (files.length === 0 || !activeContact) return;
                          e.target.value = '';
                          for (const f of files) {
                            const { meta } = await registerSessionFile(f, 'whatsapp');
                            appendMessage(activeContact.id, 'user', {
                              type: 'text',
                              text: meta.name,
                              fileAttachment: meta,
                            });
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => userFileInputRef.current?.click()}
                        className="text-zinc-400 hover:text-emerald-500 shrink-0 cursor-pointer"
                        aria-label="Attach File"
                        title="Send file from device"
                      >
                        <Paperclip className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => userPhotoInputRef.current?.click()}
                    className="text-zinc-400 hover:text-emerald-500 shrink-0"
                    aria-label="Camera or Photo"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {draftText.trim() || pendingUserImages.length > 0 ? (
              <button
                type="button"
                onClick={handleSendUserText}
                disabled={isSendingImages}
                aria-label="Send Message"
                className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 active:scale-90 transition-transform disabled:opacity-60"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onMouseDown={() => startVoiceRecording('user')}
                onMouseUp={handleMicRelease}
                onMouseLeave={handleMicRelease}
                onTouchStart={(e) => {
                  e.preventDefault();
                  startVoiceRecording('user');
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  handleMicRelease();
                }}
                onTouchCancel={handleMicRelease}
                aria-label="Hold to Record Voice Note"
                title="Hold to Record Voice Note"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all select-none ${
                  recordingFor === 'user'
                    ? 'bg-rose-500 text-white scale-110 shadow-lg'
                    : 'bg-emerald-500 text-white active:scale-95'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== FULL-SCREEN SPOOF ENGINE MODAL ==================== */}
      {isSpoofModalOpen && activeContact && (() => {
        const groupMembers = activeContact.isGroup ? getGroupMembers(activeContact) : [];
        const selectedGroupSender =
          activeContact.isGroup
            ? groupMembers.find((m) => m.id === spoofGroupSenderId) || groupMembers[0] || null
            : null;
        const spoofDisplayName = selectedGroupSender
          ? `${selectedGroupSender.name} (${activeContact.name})`
          : activeContact.name;

        return (
        <div
          className={`absolute inset-0 z-50 flex flex-col ${
            isDark ? 'bg-[#0B141A] text-white' : 'bg-white text-zinc-900'
          }`}
        >
          {/* Spoof Header (pt-12 clears Dynamic Island) */}
          <div className="pt-12 px-3 pb-2.5 bg-gradient-to-r from-emerald-950 via-teal-900 to-zinc-900 text-white border-b border-emerald-500/30 flex items-center justify-between gap-2">
            {activeContact.isGroup ? (
              <button
                type="button"
                onClick={() => {
                  setUltimateSpoofError(null);
                  setIsUltimateSpoofOpen(true);
                }}
                title="Open Ultimate Spoof (batch send as group members)"
                className="flex items-center gap-2.5 min-w-0 text-left group rounded-xl px-1.5 py-0.5 -ml-1.5 hover:bg-white/10 active:scale-[0.99] transition-all cursor-pointer"
              >
                <WAAvatar
                  mediaId={selectedGroupSender?.avatarMediaId ?? activeContact.avatarMediaId}
                  name={selectedGroupSender?.name ?? activeContact.name}
                  isGroup={!selectedGroupSender && activeContact.isGroup}
                  sizeClass="w-9 h-9"
                  textClass="text-xs"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 group-hover:text-emerald-200">
                      Spoof Control
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/40 text-[8.5px] font-bold uppercase tracking-wide text-emerald-200">
                      Ultimate
                    </span>
                  </div>
                  <h3 className="text-xs font-semibold truncate">
                    {isEditDeleteMode
                      ? 'Tap ✏️ to edit or × to delete'
                      : `Replying as ${spoofDisplayName}`}
                  </h3>
                </div>
              </button>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                <WAAvatar
                  mediaId={selectedGroupSender?.avatarMediaId ?? activeContact.avatarMediaId}
                  name={selectedGroupSender?.name ?? activeContact.name}
                  isGroup={!selectedGroupSender && activeContact.isGroup}
                  sizeClass="w-9 h-9"
                  textClass="text-xs"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Spoof Control
                    </span>
                  </div>
                  <h3 className="text-xs font-semibold truncate">
                    {isEditDeleteMode
                      ? 'Tap ✏️ to edit or × to delete'
                      : `Replying as ${spoofDisplayName}`}
                  </h3>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsEditDeleteMode((v) => {
                    const next = !v;
                    if (!next) {
                      setEditingMessageId(null);
                      setEditingMessageText('');
                    }
                    return next;
                  });
                }}
                aria-label="Toggle Edit/Delete Messages Mode"
                title="Edit / Delete Messages"
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  isEditDeleteMode
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-white/15 hover:bg-white/25 text-white'
                }`}
              >
                <Video className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (recordingFor === 'spoof') handleMicRelease();
                  setIsEditDeleteMode(false);
                  setEditingMessageId(null);
                  setEditingMessageText('');
                  setConfirmDeleteMessage(null);
                  setIsUltimateSpoofOpen(false);
                  setUltimateSpoofError(null);
                  setIsSpoofModalOpen(false);
                }}
                className="px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                Exit
              </button>
            </div>
          </div>

          {/* Unsaved Member Quick Save Bar inside Spoof Mode */}
          {!activeContact.isGroup && activeContact.isUnsavedMember && (
            <div
              className={`px-3 py-1.5 border-b flex items-center justify-between gap-2 ${
                isDark ? 'bg-[#182229] border-white/10' : 'bg-zinc-100 border-zinc-200'
              }`}
            >
              <span className="text-[10.5px] text-zinc-400 truncate">
                Unsaved group member · {activeContact.name}
              </span>
              <button
                type="button"
                onClick={() => openSaveMemberModal(activeContact)}
                className="px-2.5 py-1 rounded-full bg-emerald-500 text-white text-[10.5px] font-bold shrink-0"
              >
                Save contact
              </button>
            </div>
          )}

          {/* Group Member Selector Bar when spoofing inside a Group */}
          {activeContact.isGroup && (
            <div
              className={`px-3 py-2 border-b flex items-center gap-1.5 overflow-x-auto no-scrollbar ${
                isDark ? 'bg-[#182229] border-white/10' : 'bg-zinc-100 border-zinc-200'
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 shrink-0 mr-1">
                Send as:
              </span>
              {groupMembers.length === 0 ? (
                <span className="text-[11px] text-zinc-400">
                  Add members to pick a group sender
                </span>
              ) : (
                groupMembers.map((member) => {
                  const isSelected = selectedGroupSender?.id === member.id;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSpoofGroupSenderId(member.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : isDark
                          ? 'bg-white/10 text-zinc-300 hover:bg-white/15'
                          : 'bg-white text-zinc-700 border border-zinc-200'
                      }`}
                    >
                      <WAAvatar
                        mediaId={member.avatarMediaId}
                        name={member.name}
                        sizeClass="w-4 h-4"
                        textClass="text-[8px]"
                      />
                      {member.name}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* Interactive Thread inside Spoof Modal (double-tap to reply) */}
          {renderMessageBubbleList('spoof', spoofScrollRef)}

          {/* Spoof Reply-To Banner */}
          {spoofReplyingTo && (
            <div
              className={`px-3 py-2 border-t flex items-center justify-between gap-2 ${
                isDark ? 'bg-[#182229] border-white/10' : 'bg-zinc-100 border-zinc-200'
              }`}
            >
              <div className="min-w-0 flex-1 border-l-[3px] border-emerald-500 pl-2">
                <p className="text-[11px] font-semibold text-emerald-500 truncate flex items-center gap-1">
                  <Reply className="w-3 h-3" /> Replying as {activeContact.name} to{' '}
                  {spoofReplyingTo.senderName}
                </p>
                <p className="text-[11px] text-zinc-400 truncate">{spoofReplyingTo.preview}</p>
              </div>
              <button
                type="button"
                onClick={() => setSpoofReplyingTo(null)}
                className="p-1 text-zinc-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Spoof Emoji Picker Panel */}
          {showSpoofEmojiPicker && (
            <div
              className={`px-3 py-2 border-t grid grid-cols-8 gap-1.5 ${
                isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-zinc-50 border-zinc-200'
              }`}
            >
              {EXPANDED_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setSpoofDraftText((t) => t + emoji)}
                  className="h-8 rounded-lg text-base flex items-center justify-center hover:bg-black/10 active:scale-90"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}

          {/* Spoof Bottom Input Bar (sends as sender === 'contact' and stays open) */}
          <div
            className={`px-2.5 py-2 pb-5 border-t flex items-center gap-1.5 ${
              isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-[#F6F6F6] border-zinc-200'
            }`}
          >
            <input
              ref={spoofPhotoInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => handlePhotoUpload(e, 'contact')}
            />

            <button
              type="button"
              onClick={() => spoofPhotoInputRef.current?.click()}
              aria-label="Send Spoof Photo"
              title="Send Photo as Contact"
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                isDark ? 'text-zinc-300 hover:bg-white/10' : 'text-zinc-600 hover:bg-black/5'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
            </button>

            <div
              className={`flex-1 flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                isDark
                  ? 'bg-[#2A3942] border-emerald-500/30 text-white'
                  : 'bg-white border-emerald-500/40 text-zinc-900'
              }`}
            >
              {recordingFor === 'spoof' ? (
                <div className="flex-1 flex items-center gap-2 py-0.5 text-xs text-rose-500 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  <span>Recording {formatDuration(recordingSeconds)}...</span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowSpoofEmojiPicker((v) => !v)}
                    className="text-zinc-400 hover:text-emerald-500 shrink-0"
                    aria-label="Emoji Picker"
                  >
                    <Smile className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={spoofDraftText}
                    onChange={(e) => setSpoofDraftText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendSpoofText();
                      }
                    }}
                    placeholder={`Reply as ${selectedGroupSender?.name || activeContact.name}...`}
                    className="flex-1 bg-transparent text-xs focus:outline-none placeholder:text-zinc-400"
                  />
                </>
              )}
            </div>

            {spoofDraftText.trim() ? (
              <button
                type="button"
                onClick={handleSendSpoofText}
                aria-label="Send Spoofed Message"
                className="w-9 h-9 rounded-full bg-teal-500 text-white flex items-center justify-center shrink-0 active:scale-90"
              >
                <Send className="w-4 h-4 ml-0.5" />
              </button>
            ) : (
              <button
                type="button"
                onMouseDown={() => startVoiceRecording('spoof')}
                onMouseUp={handleMicRelease}
                onMouseLeave={handleMicRelease}
                onTouchStart={(e) => {
                  e.preventDefault();
                  startVoiceRecording('spoof');
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  handleMicRelease();
                }}
                onTouchCancel={handleMicRelease}
                aria-label="Hold to Record Spoof Voice Note"
                title="Hold to Record Voice Note as Contact"
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all select-none ${
                  recordingFor === 'spoof'
                    ? 'bg-rose-500 text-white scale-110 shadow-lg'
                    : 'bg-teal-500 text-white active:scale-95'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* ==================== ULTIMATE SPOOF MODAL (GROUP BATCH SEND) ==================== */}
          {isUltimateSpoofOpen && activeContact.isGroup && (
            <div className="absolute inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
              <div
                className={`w-full rounded-3xl p-4 shadow-2xl border space-y-3 max-h-[84vh] flex flex-col ${
                  isDark
                    ? 'bg-[#1F2C34] border-emerald-500/30 text-white'
                    : 'bg-white border-zinc-200 text-zinc-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold truncate">Ultimate Spoof</h3>
                      <p className="text-[10.5px] text-zinc-400 truncate">
                        Batch send messages in {activeContact.name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUltimateSpoofError(null);
                      setIsUltimateSpoofOpen(false);
                    }}
                    className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Group members quick-insert reference chips */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500">
                    Group Members ({groupMembers.length}) · Tap to insert
                  </p>
                  {groupMembers.length === 0 ? (
                    <p className="text-[11px] text-amber-400">
                      No members in this group yet.
                    </p>
                  ) : (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                      {groupMembers.map((member) => (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => {
                            setUltimateSpoofError(null);
                            setUltimateSpoofInput((prev) => {
                              const trimmed = prev.trimEnd();
                              if (!trimmed) return `${member.name}\n/`;
                              return `${trimmed}\n${member.name}\n/`;
                            });
                          }}
                          className={`px-2 py-1 rounded-full text-[10.5px] font-semibold flex items-center gap-1 shrink-0 transition-colors ${
                            isDark
                              ? 'bg-white/10 hover:bg-emerald-500/25 text-zinc-200'
                              : 'bg-zinc-100 hover:bg-emerald-50 text-zinc-800 border border-zinc-200'
                          }`}
                        >
                          <WAAvatar
                            mediaId={member.avatarMediaId}
                            name={member.name}
                            sizeClass="w-3.5 h-3.5"
                            textClass="text-[7px]"
                          />
                          {member.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className={`px-2.5 py-2 rounded-xl text-[10.5px] leading-relaxed font-mono whitespace-pre-line ${
                    isDark ? 'bg-[#182229] text-zinc-300' : 'bg-emerald-50/70 text-zinc-700'
                  }`}
                >
                  <span className="font-sans font-semibold text-emerald-400">Format:</span>{'\n'}
                  {'Group member\n/Message/\nGroup member\n/Message/'}
                </div>

                <textarea
                  rows={6}
                  value={ultimateSpoofInput}
                  onChange={(e) => {
                    setUltimateSpoofInput(e.target.value);
                    if (ultimateSpoofError) setUltimateSpoofError(null);
                  }}
                  placeholder={
                    groupMembers.length >= 2
                      ? `${groupMembers[0].name}\n/My guy! How far na?/\n${groupMembers[1].name}\n/We dey o, just active!/`
                      : groupMembers.length === 1
                        ? `${groupMembers[0].name}\n/Hello everyone!/`
                        : 'Group member\n/Message/\nGroup member\n/Message/'
                  }
                  className={`w-full rounded-2xl p-3 text-xs leading-relaxed resize-none border focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                    isDark
                      ? 'bg-[#2A3942] border-white/10 text-white placeholder:text-zinc-500'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400'
                  }`}
                />

                {ultimateSpoofError && (
                  <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-[11px] font-medium flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{ultimateSpoofError}</span>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUltimateSpoofError(null);
                      setIsUltimateSpoofOpen(false);
                    }}
                    className={`flex-1 py-2.5 rounded-2xl text-xs font-semibold ${
                      isDark ? 'bg-white/10 text-zinc-200' : 'bg-zinc-100 text-zinc-700'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitUltimateSpoof}
                    className="flex-1 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        );
      })()}

      {/* ==================== MODAL: ADD CONTACT ==================== */}
      {showAddContact && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleCreateContact}
            className={`w-full rounded-3xl p-4 shadow-2xl border space-y-3 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">New Contact</h3>
              <button
                type="button"
                onClick={() => setShowAddContact(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Picture Upload */}
            <div className="flex items-center gap-3">
              <label className="cursor-pointer relative group">
                {newContactAvatarPreview ? (
                  <img
                    src={newContactAvatarPreview}
                    alt="Preview"
                    className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-dashed border-emerald-500 flex items-center justify-center text-emerald-500">
                    <Camera className="w-5 h-5" />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setNewContactAvatarFile(f);
                    if (newContactAvatarPreview) URL.revokeObjectURL(newContactAvatarPreview);
                    setNewContactAvatarPreview(URL.createObjectURL(f));
                  }}
                />
              </label>
              <div className="text-[11px] text-zinc-400">
                <p className="font-semibold text-emerald-500">Upload Profile Picture</p>
                <p>Stored safely in IndexedDB</p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Name</label>
              <input
                type="text"
                required
                value={newContactName}
                onChange={(e) => setNewContactName(e.target.value)}
                placeholder="e.g. Sophia Laurent"
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={newContactPhone}
                onChange={(e) => setNewContactPhone(e.target.value)}
                placeholder="+1 (555) 234-5678"
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <div className="flex items-center gap-3 pt-1">
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={newContactIsFav}
                  onChange={(e) => setNewContactIsFav(e.target.checked)}
                  className="accent-emerald-500"
                />
                Favorite
              </label>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={newContactIsGroup}
                  onChange={(e) => setNewContactIsGroup(e.target.checked)}
                  className="accent-emerald-500"
                />
                Group Chat
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-[0.98]"
            >
              Save Contact
            </button>
          </form>
        </div>
      )}

      {/* ==================== MODAL: USER PROFILE ==================== */}
      {showProfileModal && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveProfile}
            className={`w-full rounded-3xl p-4 shadow-2xl border space-y-3 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Your Profile</h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label className="cursor-pointer relative">
                <WAAvatar
                  mediaId={profile.avatarMediaId}
                  name={profile.name}
                  sizeClass="w-16 h-16"
                  textClass="text-lg"
                />
                <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                  <Camera className="w-3 h-3" />
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProfilePicChange}
                />
              </label>
              <div className="text-xs text-zinc-400">
                <p className="font-semibold text-emerald-500">Tap photo to update</p>
                <p className="text-[11px]">Visible on your profile & voice notes</p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Your Name</label>
              <input
                type="text"
                value={editProfileName}
                onChange={(e) => setEditProfileName(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={editProfilePhone}
                onChange={(e) => setEditProfilePhone(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold"
            >
              Save Profile
            </button>
          </form>
        </div>
      )}

      {/* ==================== MODAL: SETTINGS ==================== */}
      {showSettingsModal && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div
            className={`w-full rounded-3xl p-4 shadow-2xl border space-y-4 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Settings</h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Theme Toggle */}
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-2.5">
                {isDark ? (
                  <Moon className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500" />
                )}
                <div>
                  <p className="text-xs font-semibold">Appearance</p>
                  <p className="text-[10.5px] text-zinc-400">
                    {isDark ? 'Dark Mode' : 'Light Mode'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => {
                    const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
                    return {
                      ...prev,
                      theme: nextTheme,
                      myBubbleColor: nextTheme === 'dark' ? '#005C4B' : '#D9FDD3',
                      contactBubbleColor: nextTheme === 'dark' ? '#202C33' : '#FFFFFF',
                    };
                  })
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold ${
                  isDark
                    ? 'bg-emerald-500 text-white'
                    : 'bg-zinc-900 text-white'
                }`}
              >
                Switch to {isDark ? 'Light' : 'Dark'}
              </button>
            </div>

            {/* Outgoing Bubble Color */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold">Outgoing Bubble Color</span>
                <input
                  type="color"
                  value={settings.myBubbleColor}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, myBubbleColor: e.target.value }))
                  }
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
              <div className="flex items-center gap-2">
                {MY_BUBBLE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({ ...prev, myBubbleColor: p.color }))
                    }
                    style={{ backgroundColor: p.color }}
                    title={p.label}
                    className={`w-7 h-7 rounded-full border-2 ${
                      settings.myBubbleColor.toLowerCase() === p.color.toLowerCase()
                        ? 'border-emerald-400 scale-110'
                        : 'border-zinc-500/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Incoming Bubble Color */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold">Incoming Bubble Color</span>
                <input
                  type="color"
                  value={settings.contactBubbleColor}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, contactBubbleColor: e.target.value }))
                  }
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
              <div className="flex items-center gap-2">
                {CONTACT_BUBBLE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({ ...prev, contactBubbleColor: p.color }))
                    }
                    style={{ backgroundColor: p.color }}
                    title={p.label}
                    className={`w-7 h-7 rounded-full border-2 ${
                      settings.contactBubbleColor.toLowerCase() === p.color.toLowerCase()
                        ? 'border-emerald-400 scale-110'
                        : 'border-zinc-500/40'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowSettingsModal(false)}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD / SWITCH ACCOUNT ==================== */}
      {showAddAccountModal && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div
            className={`w-full max-h-[85%] overflow-y-auto rounded-3xl p-4 shadow-2xl border space-y-4 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-500" />
                Accounts
              </h3>
              <button
                type="button"
                onClick={() => setShowAddAccountModal(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Saved Accounts Switcher */}
            {accounts.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
                  Saved Accounts ({accounts.length})
                </p>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {accounts.map((acc) => {
                    const isActive = acc.id === activeAccountId;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleSwitchAccount(acc.id)}
                        className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2.5 text-left transition-colors ${
                          isActive
                            ? 'border-emerald-500/50 bg-emerald-500/10'
                            : isDark
                            ? 'border-white/10 bg-[#0B141A]/60 hover:bg-white/5'
                            : 'border-zinc-200 bg-zinc-50 hover:bg-zinc-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <WAAvatar
                            mediaId={acc.avatarMediaId}
                            name={acc.name}
                            sizeClass="w-9 h-9"
                            textClass="text-xs"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{acc.name}</p>
                            <p className="text-[10px] text-zinc-400 truncate">{acc.phone}</p>
                          </div>
                        </div>
                        {isActive ? (
                          <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-zinc-400 shrink-0">
                            Switch
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Add New Account Form */}
            <form
              onSubmit={handleCreateAccount}
              className={`space-y-3 pt-3 border-t ${
                isDark ? 'border-white/10' : 'border-zinc-200'
              }`}
            >
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-zinc-400">
                Add New Account
              </p>

              <div className="flex items-center gap-3">
                <label className="cursor-pointer relative">
                  {newAccAvatarPreview ? (
                    <img
                      src={newAccAvatarPreview}
                      alt="Preview"
                      className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-dashed border-emerald-500 flex items-center justify-center text-emerald-500">
                      <Camera className="w-4 h-4" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setNewAccAvatarFile(f);
                      if (newAccAvatarPreview) URL.revokeObjectURL(newAccAvatarPreview);
                      setNewAccAvatarPreview(URL.createObjectURL(f));
                    }}
                  />
                </label>
                <div className="text-[11px] text-zinc-400">
                  <p className="font-semibold text-emerald-500">Upload Profile Photo</p>
                  <p>Stored safely in IndexedDB</p>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  required
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="e.g. Work Account"
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                    isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={newAccPhone}
                  onChange={(e) => setNewAccPhone(e.target.value)}
                  placeholder="+1 (555) 789-1234"
                  className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                    isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                  }`}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-[0.98]"
              >
                Add & Switch Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: DELETE ACCOUNT ==================== */}
      {showDeleteAccountModal && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div
            className={`w-full max-h-[82%] overflow-y-auto rounded-3xl p-4 shadow-2xl border space-y-3.5 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-rose-500 flex items-center gap-2">
                <Trash2 className="w-4 h-4" />
                Delete Account
              </h3>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteAccountId(null);
                  setShowDeleteAccountModal(false);
                }}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Choose any saved account below to remove it along with its saved chats and media.
            </p>

            {accounts.length === 0 ? (
              <div className="py-6 text-center space-y-3">
                <p className="text-xs text-zinc-400">No saved accounts found.</p>
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteAccountModal(false);
                    setShowAddAccountModal(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold"
                >
                  Add Account
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {accounts.map((acc) => {
                  const isActive = acc.id === activeAccountId;
                  const isConfirming = confirmDeleteAccountId === acc.id;
                  return (
                    <div
                      key={acc.id}
                      className={`p-2.5 rounded-2xl border space-y-2 ${
                        isConfirming
                          ? 'border-rose-500/50 bg-rose-500/10'
                          : isDark
                          ? 'border-white/10 bg-[#0B141A]/60'
                          : 'border-zinc-200 bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <WAAvatar
                            mediaId={acc.avatarMediaId}
                            name={acc.name}
                            sizeClass="w-9 h-9"
                            textClass="text-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold truncate">{acc.name}</p>
                              {isActive && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-bold shrink-0">
                                  Active
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-zinc-400 truncate">{acc.phone}</p>
                          </div>
                        </div>

                        {!isConfirming && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAccountId(acc.id)}
                            aria-label={`Delete ${acc.name}`}
                            className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 text-[11px] font-bold flex items-center gap-1 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        )}
                      </div>

                      {isConfirming && (
                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-rose-500/20">
                          <span className="text-[10.5px] font-semibold text-rose-400">
                            Delete permanently?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAccountId(null)}
                              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold ${
                                isDark ? 'bg-white/10 text-zinc-200' : 'bg-zinc-200 text-zinc-700'
                              }`}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSavedAccount(acc.id)}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10.5px] font-bold"
                            >
                              Confirm
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setConfirmDeleteAccountId(null);
                setShowDeleteAccountModal(false);
              }}
              className={`w-full py-2.5 rounded-xl text-xs font-bold ${
                isDark ? 'bg-white/10 text-zinc-200' : 'bg-zinc-200 text-zinc-800'
              }`}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ==================== MODAL: 3-DOTS MENU SPOOF (UNREAD COMPOSER + GROUP FLOW) ==================== */}
      {showMenuSpoofModal && (() => {
        const spoofTarget = contacts.find((c) => c.id === menuSpoofContactId) || null;
        const isGroupTarget = Boolean(spoofTarget?.isGroup);
        const targetGroupMembers = spoofTarget && isGroupTarget ? getGroupMembers(spoofTarget) : [];
        const selectedGroupMember =
          isGroupTarget && menuSpoofGroupMemberId
            ? targetGroupMembers.find((m) => m.id === menuSpoofGroupMemberId) || null
            : null;
        const needsGroupMemberPick = Boolean(
          spoofTarget && isGroupTarget && targetGroupMembers.length > 0 && !selectedGroupMember
        );
        const spoofTargetMessages = spoofTarget ? messagesMap[spoofTarget.id] || [] : [];
        const senderLabel = selectedGroupMember
          ? `${selectedGroupMember.name} in ${spoofTarget?.name}`
          : spoofTarget?.name || '';

        return (
          <div
            className={`absolute inset-0 z-50 flex flex-col ${
              isDark ? 'bg-[#0B141A] text-white' : 'bg-white text-zinc-900'
            }`}
          >
            {/* Header */}
            <div className="pt-12 px-3 pb-2.5 bg-gradient-to-r from-emerald-950 via-teal-900 to-zinc-900 text-white border-b border-emerald-500/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {spoofTarget && (
                  <button
                    type="button"
                    onClick={() => {
                      if (recordingFor === 'menu-spoof') handleMicRelease();
                      if (isGroupTarget && selectedGroupMember) {
                        setMenuSpoofGroupMemberId(null);
                      } else {
                        setMenuSpoofContactId(null);
                        setMenuSpoofGroupMemberId(null);
                      }
                      setShowMenuSpoofEmojiPicker(false);
                    }}
                    className="p-1 rounded-full hover:bg-white/15 text-emerald-300 shrink-0"
                    aria-label="Back"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}
                {selectedGroupMember ? (
                  <WAAvatar
                    mediaId={selectedGroupMember.avatarMediaId}
                    name={selectedGroupMember.name}
                    sizeClass="w-8 h-8"
                    textClass="text-xs"
                  />
                ) : spoofTarget ? (
                  <WAAvatar
                    mediaId={spoofTarget.avatarMediaId}
                    name={spoofTarget.name}
                    isGroup={spoofTarget.isGroup}
                    sizeClass="w-8 h-8"
                    textClass="text-xs"
                  />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 block leading-none">
                    Spoof Incoming
                  </span>
                  <h3 className="text-xs font-semibold truncate mt-0.5">
                    {!spoofTarget
                      ? 'Select contact or group'
                      : needsGroupMemberPick
                      ? `Select contact in ${spoofTarget.name}`
                      : `Texting you as ${senderLabel}`}
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {spoofTarget && spoofTarget.unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">
                    {spoofTarget.unreadCount} unread
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (recordingFor === 'menu-spoof') handleMicRelease();
                    setShowMenuSpoofModal(false);
                    setMenuSpoofContactId(null);
                    setMenuSpoofGroupMemberId(null);
                    setShowMenuSpoofEmojiPicker(false);
                  }}
                  className="px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Done
                </button>
              </div>
            </div>

            {/* Step 1: Select Contact or Group */}
            {!spoofTarget ? (
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                <p className="text-[11px] text-zinc-400 px-1">
                  Pick a contact or group below. If you select a group, you will then pick which contact replies. Any message sent arrives unread with an updated badge.
                </p>

                {contacts.filter((c) => !c.isUnsavedMember || (messagesMap[c.id]?.length || 0) > 0).length === 0 ? (
                  <div className="py-12 px-4 text-center space-y-3">
                    <p className="text-xs text-zinc-400">
                      No contacts saved in this account yet. Add a contact first.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMenuSpoofModal(false);
                        setShowAddContact(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-bold"
                    >
                      Add Contact
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-black/5 dark:divide-white/5">
                    {contacts
                      .filter((c) => !c.isUnsavedMember || (messagesMap[c.id]?.length || 0) > 0)
                      .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          if (!c.isGroup || getGroupMembers(c).length === 0) {
                            markUserMessagesRead(c.id);
                          }
                          setMenuSpoofContactId(c.id);
                          setMenuSpoofGroupMemberId(null);
                        }}
                        className={`w-full px-3 py-3 flex items-center justify-between gap-3 text-left rounded-2xl transition-colors ${
                          isDark ? 'hover:bg-white/5 active:bg-white/10' : 'hover:bg-zinc-50 active:bg-zinc-100'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <WAAvatar
                            mediaId={c.avatarMediaId}
                            name={c.name}
                            isGroup={c.isGroup}
                            sizeClass="w-11 h-11"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-[13px] font-semibold truncate">{c.name}</p>
                              {c.isGroup && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-500 font-bold shrink-0">
                                  Group
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 truncate">{c.phone}</p>
                          </div>
                        </div>
                        {c.unreadCount > 0 && (
                          <span className="min-w-[20px] h-[20px] px-1.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {c.unreadCount}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : needsGroupMemberPick ? (
              /* Step 2 (Group only): Pick which contact in the group replies */
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                <p className="text-[11px] text-zinc-400 px-1">
                  Select a contact in <strong className="text-emerald-500">{spoofTarget.name}</strong> to reply:
                </p>
                <div className="divide-y divide-black/5 dark:divide-white/5">
                  {targetGroupMembers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => {
                        markUserMessagesRead(spoofTarget.id);
                        setMenuSpoofGroupMemberId(member.id);
                      }}
                      className={`w-full px-3 py-3 flex items-center gap-3 text-left rounded-2xl transition-colors ${
                        isDark ? 'hover:bg-white/5 active:bg-white/10' : 'hover:bg-zinc-50 active:bg-zinc-100'
                      }`}
                    >
                      <WAAvatar
                        mediaId={member.avatarMediaId}
                        name={member.name}
                        sizeClass="w-11 h-11"
                      />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold truncate">{member.name}</p>
                        <p className="text-[11px] text-zinc-400 truncate">{member.phone}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Step 3: Unread Composer as Selected Contact (or Selected Group Member) */
              <>
                <div
                  ref={menuSpoofScrollRef}
                  className={`flex-1 overflow-y-auto px-3 py-3 space-y-2.5 ${
                    isDark ? 'bg-[#0B141A]' : 'bg-[#EFEAE2]'
                  }`}
                >
                  <div className="flex justify-center my-1">
                    <span
                      className={`text-[10px] px-2.5 py-1 rounded-lg text-center max-w-[85%] ${
                        isDark ? 'bg-[#182229] text-emerald-300' : 'bg-[#FFF5C4] text-zinc-700'
                      }`}
                    >
                      Messages sent here arrive from {senderLabel} as unread with an updated badge.
                    </span>
                  </div>

                  {spoofTargetMessages.map((msg) => {
                    const isOwn = msg.sender === 'user';
                    const bubbleBg = isOwn
                      ? settings.myBubbleColor || (isDark ? '#005C4B' : '#D9FDD3')
                      : settings.contactBubbleColor || (isDark ? '#202C33' : '#FFFFFF');
                    const darkText = !isHexDark(bubbleBg);
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          style={{ backgroundColor: bubbleBg }}
                          className={`max-w-[80%] px-2.5 py-1.5 shadow-xs ${
                            isOwn ? 'rounded-2xl rounded-tr-xs' : 'rounded-2xl rounded-tl-xs'
                          } ${darkText ? 'text-zinc-900' : 'text-white'}`}
                        >
                          {isGroupTarget && !isOwn && msg.senderName && (
                            <p className="text-[11px] font-bold text-emerald-500 leading-tight mb-0.5">
                              {msg.senderName}
                            </p>
                          )}
                          {msg.type === 'text' && (
                            <p className="text-[13px] leading-[1.35] whitespace-pre-wrap break-words">
                              {msg.text}
                            </p>
                          )}
                          {msg.type === 'image' && (
                            <div className="pt-0.5 pb-1">
                              <WAPhotoBubble
                                mediaId={msg.mediaId}
                                mediaIds={msg.mediaIds}
                                onOpenFull={openLightbox}
                              />
                              {msg.text && (
                                <p className="text-[13px] leading-[1.35] whitespace-pre-wrap break-words pt-1">
                                  {msg.text}
                                </p>
                              )}
                            </div>
                          )}
                          {msg.type === 'audio' && (
                            <WAVoiceNoteBubble
                              mediaId={msg.mediaId}
                              durationSec={msg.durationSec}
                              isOwn={isOwn}
                              darkText={darkText}
                              avatarMediaId={
                                isOwn
                                  ? profile.avatarMediaId
                                  : msg.senderAvatarMediaId || spoofTarget.avatarMediaId
                              }
                              senderName={
                                isOwn ? profile.name : msg.senderName || spoofTarget.name
                              }
                            />
                          )}
                          <div className="flex items-center justify-end gap-1 mt-0.5">
                            <span
                              className={`text-[9.5px] leading-none ${
                                darkText ? 'text-zinc-500' : 'text-white/65'
                              }`}
                            >
                              {msg.timestamp}
                            </span>
                            {isOwn && renderStatusTicks(msg.status, darkText)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {showMenuSpoofEmojiPicker && (
                  <div
                    className={`px-3 py-2 border-t grid grid-cols-8 gap-1.5 ${
                      isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-zinc-50 border-zinc-200'
                    }`}
                  >
                    {EXPANDED_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setMenuSpoofDraftText((t) => t + emoji)}
                        className="h-8 rounded-lg text-base flex items-center justify-center hover:bg-black/10 active:scale-90"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                <div
                  className={`px-2.5 py-2 pb-5 border-t flex items-center gap-1.5 ${
                    isDark ? 'bg-[#1F2C34] border-white/10' : 'bg-[#F6F6F6] border-zinc-200'
                  }`}
                >
                  <input
                    ref={menuSpoofPhotoInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) =>
                      handlePhotoUpload(e, 'contact', spoofTarget.id, true)
                    }
                  />

                  <button
                    type="button"
                    onClick={() => menuSpoofPhotoInputRef.current?.click()}
                    aria-label="Send Unread Photo"
                    title="Send Photo as Contact"
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                      isDark ? 'text-zinc-300 hover:bg-white/10' : 'text-zinc-600 hover:bg-black/5'
                    }`}
                  >
                    <ImageIcon className="w-4 h-4" />
                  </button>

                  <div
                    className={`flex-1 flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                      isDark
                        ? 'bg-[#2A3942] border-emerald-500/30 text-white'
                        : 'bg-white border-emerald-500/40 text-zinc-900'
                    }`}
                  >
                    {recordingFor === 'menu-spoof' ? (
                      <div className="flex-1 flex items-center gap-2 py-0.5 text-xs text-rose-500 font-semibold">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        <span>Recording {formatDuration(recordingSeconds)}...</span>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowMenuSpoofEmojiPicker((v) => !v)}
                          className="text-zinc-400 hover:text-emerald-500 shrink-0"
                          aria-label="Emoji Picker"
                        >
                          <Smile className="w-4 h-4" />
                        </button>
                        <input
                          type="text"
                          value={menuSpoofDraftText}
                          onChange={(e) => setMenuSpoofDraftText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMenuSpoofText();
                            }
                          }}
                          placeholder={`Text you as ${selectedGroupMember?.name || spoofTarget.name}...`}
                          className="flex-1 bg-transparent text-xs focus:outline-none placeholder:text-zinc-400"
                        />
                      </>
                    )}
                  </div>

                  {menuSpoofDraftText.trim() ? (
                    <button
                      type="button"
                      onClick={handleSendMenuSpoofText}
                      aria-label="Send Unread Spoof Message"
                      className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 active:scale-90"
                    >
                      <Send className="w-4 h-4 ml-0.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onMouseDown={() => startVoiceRecording('menu-spoof')}
                      onMouseUp={handleMicRelease}
                      onMouseLeave={handleMicRelease}
                      onTouchStart={(e) => {
                        e.preventDefault();
                        startVoiceRecording('menu-spoof');
                      }}
                      onTouchEnd={(e) => {
                        e.preventDefault();
                        handleMicRelease();
                      }}
                      onTouchCancel={handleMicRelease}
                      aria-label="Hold to Record Unread Voice Note"
                      title="Hold to Record Voice Note as Contact"
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all select-none ${
                        recordingFor === 'menu-spoof'
                          ? 'bg-rose-500 text-white scale-110 shadow-lg'
                          : 'bg-emerald-500 text-white active:scale-95'
                      }`}
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })()}

      {/* ==================== MODAL: ADD GROUP ==================== */}
      {showAddGroupModal && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleCreateGroup}
            className={`w-full max-h-[85%] overflow-y-auto rounded-3xl p-4 shadow-2xl border space-y-3 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-500" />
                New Group
              </h3>
              <button
                type="button"
                onClick={() => setShowAddGroupModal(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label className="cursor-pointer relative">
                {newGroupAvatarPreview ? (
                  <img
                    src={newGroupAvatarPreview}
                    alt="Group preview"
                    className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-dashed border-emerald-500 flex items-center justify-center text-emerald-500">
                    <Camera className="w-5 h-5" />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setNewGroupAvatarFile(f);
                    if (newGroupAvatarPreview) URL.revokeObjectURL(newGroupAvatarPreview);
                    setNewGroupAvatarPreview(URL.createObjectURL(f));
                  }}
                />
              </label>
              <div className="text-[11px] text-zinc-400">
                <p className="font-semibold text-emerald-500">Group Icon (Optional)</p>
                <p>Stored safely in IndexedDB</p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Group Name</label>
              <input
                type="text"
                required
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. Weekend Trip"
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                Add Contacts to Group ({newGroupMemberIds.length} selected)
              </label>
              <div className="max-h-40 overflow-y-auto space-y-1.5 pr-0.5">
                {savedContacts.length === 0 ? (
                  <p className="text-[11px] text-zinc-400 py-2">
                    No saved contacts yet. You can still create the group and add contacts later.
                  </p>
                ) : (
                  savedContacts.map((c) => {
                      const checked = newGroupMemberIds.includes(c.id);
                      return (
                        <label
                          key={c.id}
                          className={`flex items-center justify-between gap-2.5 p-2 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? 'border-emerald-500/50 bg-emerald-500/10'
                              : isDark
                              ? 'border-white/10 bg-[#0B141A]/50'
                              : 'border-zinc-200 bg-zinc-50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <WAAvatar
                              mediaId={c.avatarMediaId}
                              name={c.name}
                              sizeClass="w-8 h-8"
                              textClass="text-[10px]"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{c.name}</p>
                              <p className="text-[10px] text-zinc-400 truncate">{c.phone}</p>
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setNewGroupMemberIds((prev) =>
                                prev.includes(c.id)
                                  ? prev.filter((id) => id !== c.id)
                                  : [...prev, c.id]
                              )
                            }
                            className="accent-emerald-500 w-4 h-4 shrink-0"
                          />
                        </label>
                      );
                    })
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-[0.98]"
            >
              Create Group
            </button>
          </form>
        </div>
      )}

      {/* ==================== MODAL: JOIN GROUP ==================== */}
      {showJoinGroupModal && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleJoinGroup}
            className={`w-full max-h-[88%] overflow-y-auto rounded-3xl p-4 shadow-2xl border space-y-3 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Link2 className="w-4 h-4 text-emerald-500" />
                Join Group
              </h3>
              <button
                type="button"
                onClick={() => setShowJoinGroupModal(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label className="cursor-pointer relative">
                {joinGroupAvatarPreview ? (
                  <img
                    src={joinGroupAvatarPreview}
                    alt="Join group preview"
                    className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-dashed border-emerald-500 flex items-center justify-center text-emerald-500">
                    <Camera className="w-5 h-5" />
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setJoinGroupAvatarFile(f);
                    if (joinGroupAvatarPreview) URL.revokeObjectURL(joinGroupAvatarPreview);
                    setJoinGroupAvatarPreview(URL.createObjectURL(f));
                  }}
                />
              </label>
              <div className="text-[11px] text-zinc-400">
                <p className="font-semibold text-emerald-500">Group Icon (Optional)</p>
                <p>Enter group details &amp; add members</p>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">Group Name</label>
              <input
                type="text"
                required
                value={joinGroupName}
                onChange={(e) => setJoinGroupName(e.target.value)}
                placeholder="e.g. Investors Circle"
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Invite Link or Code (Optional)
              </label>
              <input
                type="text"
                value={joinGroupCode}
                onChange={(e) => setJoinGroupCode(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            {/* Add Members Button & Contacts / Non-Contact Selector */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowJoinAddMembers((v) => !v)}
                className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-between transition-colors ${
                  showJoinAddMembers
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-500'
                    : isDark
                    ? 'border-white/10 bg-[#0B141A] text-zinc-200 hover:bg-white/5'
                    : 'border-zinc-300 bg-zinc-50 text-zinc-800 hover:bg-zinc-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-emerald-500" />
                  Add Members
                </span>
                <span className="text-[11px] font-bold text-emerald-500">
                  {joinGroupMemberIds.length + joinGroupNonContacts.length} added
                </span>
              </button>

              {showJoinAddMembers && (
                <div
                  className={`rounded-2xl border p-2.5 space-y-2.5 ${
                    isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-200'
                  }`}
                >
                  {/* Selection Mode Tabs: From Contacts vs Non-Contact */}
                  <div
                    className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${
                      isDark ? 'bg-[#1F2C34]' : 'bg-zinc-200/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setJoinMemberTab('contacts')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                        joinMemberTab === 'contacts'
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : isDark
                          ? 'text-zinc-300'
                          : 'text-zinc-700'
                      }`}
                    >
                      Contacts ({joinGroupMemberIds.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setJoinMemberTab('non-contact')}
                      className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                        joinMemberTab === 'non-contact'
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : isDark
                          ? 'text-zinc-300'
                          : 'text-zinc-700'
                      }`}
                    >
                      Non-Contact ({joinGroupNonContacts.length})
                    </button>
                  </div>

                  {joinMemberTab === 'contacts' ? (
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-0.5">
                      {savedContacts.length === 0 ? (
                        <p className="text-[11px] text-zinc-400 py-2 text-center">
                          No saved contacts yet. Switch to &ldquo;Non-Contact&rdquo; to add members by name.
                        </p>
                      ) : (
                        savedContacts.map((c) => {
                          const checked = joinGroupMemberIds.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className={`flex items-center justify-between gap-2.5 p-2 rounded-xl border cursor-pointer transition-colors ${
                                checked
                                  ? 'border-emerald-500/50 bg-emerald-500/10'
                                  : isDark
                                  ? 'border-white/10 bg-[#1F2C34]/60'
                                  : 'border-zinc-200 bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <WAAvatar
                                  mediaId={c.avatarMediaId}
                                  name={c.name}
                                  sizeClass="w-7 h-7"
                                  textClass="text-[10px]"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">{c.name}</p>
                                  <p className="text-[10px] text-zinc-400 truncate">{c.phone}</p>
                                </div>
                              </div>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setJoinGroupMemberIds((prev) =>
                                    prev.includes(c.id)
                                      ? prev.filter((id) => id !== c.id)
                                      : [...prev, c.id]
                                  )
                                }
                                className="accent-emerald-500 w-4 h-4 shrink-0"
                              />
                            </label>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[10.5px] text-zinc-400 leading-snug">
                        Enter non-contact member names (one per line, in order):
                      </p>
                      <textarea
                        rows={3}
                        value={joinGroupNonContactInput}
                        onChange={(e) => setJoinGroupNonContactInput(e.target.value)}
                        placeholder={'James Miley\nDave Bones\nFarrell James'}
                        className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 resize-none ${
                          isDark
                            ? 'bg-[#1F2C34] border-white/10 text-white'
                            : 'bg-white border-zinc-300 text-zinc-900'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={handleAddNonContactLines}
                        disabled={!joinGroupNonContactInput.trim()}
                        className="w-full py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-40 text-emerald-500 text-[11px] font-bold"
                      >
                        + Add Non-Contact Members
                      </button>

                      {joinGroupNonContacts.length > 0 && (
                        <div className="max-h-28 overflow-y-auto space-y-1 pt-1">
                          {joinGroupNonContacts.map((nm, idx) => (
                            <div
                              key={nm.id}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border ${
                                isDark
                                  ? 'border-white/10 bg-[#1F2C34]/70'
                                  : 'border-zinc-200 bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="text-[10px] font-bold text-emerald-500 shrink-0">
                                  #{idx + 1}
                                </span>
                                <span className="text-xs font-medium truncate">{nm.name}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setJoinGroupNonContacts((prev) =>
                                    prev.filter((item) => item.id !== nm.id)
                                  )
                                }
                                aria-label={`Remove ${nm.name}`}
                                className="p-0.5 text-zinc-400 hover:text-rose-500 shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-[0.98]"
            >
              Join Group
            </button>
          </form>
        </div>
      )}

      {/* ==================== MODAL: CONTACT / GROUP INFO ==================== */}
      {showContactInfoModal && activeContact && (
        <div className="absolute inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveContactInfo}
            className={`w-full max-h-[85%] overflow-y-auto rounded-3xl p-4 shadow-2xl border space-y-3.5 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {activeContact.isGroup ? 'Group Info' : 'Contact Info'}
              </h3>
              <button
                type="button"
                onClick={() => setShowContactInfoModal(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 pt-1">
              <label className="cursor-pointer relative">
                {editContactAvatarPreview ? (
                  <img
                    src={editContactAvatarPreview}
                    alt="Updated avatar"
                    className="w-20 h-20 rounded-full object-cover border-2 border-emerald-500"
                  />
                ) : (
                  <WAAvatar
                    mediaId={activeContact.avatarMediaId}
                    name={activeContact.name}
                    isGroup={activeContact.isGroup}
                    sizeClass="w-20 h-20"
                    textClass="text-xl"
                  />
                )}
                <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <Camera className="w-3.5 h-3.5" />
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setEditContactAvatarFile(f);
                    if (editContactAvatarPreview) URL.revokeObjectURL(editContactAvatarPreview);
                    setEditContactAvatarPreview(URL.createObjectURL(f));
                  }}
                />
              </label>
              <span className="text-[11px] font-semibold text-emerald-500">
                Tap photo to change picture
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                {activeContact.isGroup ? 'Group Name' : 'Name'}
              </label>
              <input
                type="text"
                required
                value={editContactName}
                onChange={(e) => setEditContactName(e.target.value)}
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-medium text-zinc-400 mb-1">
                <Lock className="w-3 h-3" />
                {activeContact.isGroup ? 'Group Details (Locked)' : 'Phone Number (Locked)'}
              </label>
              <input
                type="text"
                readOnly
                disabled
                value={activeContact.phone}
                className={`w-full px-3 py-2 rounded-xl text-xs border opacity-70 cursor-not-allowed ${
                  isDark
                    ? 'bg-[#0B141A]/60 border-white/10 text-zinc-400'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-500'
                }`}
              />
            </div>

            {activeContact.isGroup && (() => {
              const members = getGroupMembers(activeContact);
              return (
                <div>
                  <p className="text-[11px] font-medium text-zinc-400 mb-1.5">
                    Members ({members.length}) · Tap any member to chat &amp; spoof
                  </p>
                  <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
                    {members.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleOpenGroupMemberChat(m, activeContact.id)}
                        className={`w-full p-2.5 rounded-2xl border flex items-center justify-between gap-2 text-left transition-colors ${
                          isDark
                            ? 'bg-[#0B141A]/80 border-white/10 hover:bg-white/10'
                            : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-100'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <WAAvatar
                            mediaId={m.avatarMediaId}
                            name={m.name}
                            sizeClass="w-9 h-9"
                            textClass="text-xs"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-semibold truncate">{m.name}</p>
                              {!m.isSavedContact && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 font-bold shrink-0">
                                  Non-contact
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-zinc-400 truncate">{m.phone}</p>
                          </div>
                        </div>
                        <span className="text-[10.5px] font-semibold text-emerald-500 flex items-center gap-1 shrink-0">
                          <MessageCircle className="w-3.5 h-3.5" />
                          Chat
                          <ChevronRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-[0.98]"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* ==================== MODAL: SAVE UNSAVED GROUP MEMBER AS CONTACT ==================== */}
      {showSaveMemberModal && activeContact && (
        <div className="absolute inset-0 z-[75] bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <form
            onSubmit={handleSaveUnsavedMember}
            className={`w-full rounded-3xl p-4 shadow-2xl border space-y-3.5 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-emerald-500" />
                Save Contact
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveMemberModal(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 pt-1">
              <label className="cursor-pointer relative">
                {saveMemberAvatarPreview ? (
                  <img
                    src={saveMemberAvatarPreview}
                    alt="Contact avatar preview"
                    className="w-20 h-20 rounded-full object-cover border-2 border-emerald-500"
                  />
                ) : (
                  <WAAvatar
                    mediaId={activeContact.avatarMediaId}
                    name={saveMemberName || activeContact.name}
                    sizeClass="w-20 h-20"
                    textClass="text-xl"
                  />
                )}
                <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md">
                  <Camera className="w-3.5 h-3.5" />
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setSaveMemberAvatarFile(f);
                    if (saveMemberAvatarPreview) URL.revokeObjectURL(saveMemberAvatarPreview);
                    setSaveMemberAvatarPreview(URL.createObjectURL(f));
                  }}
                />
              </label>
              <span className="text-[11px] font-semibold text-emerald-500">
                Tap photo to add profile picture
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Name
              </label>
              <input
                type="text"
                required
                value={saveMemberName}
                onChange={(e) => setSaveMemberName(e.target.value)}
                placeholder="Enter contact name"
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={saveMemberPhone}
                onChange={(e) => setSaveMemberPhone(e.target.value)}
                placeholder="+1 (555) 234-5678"
                className={`w-full px-3 py-2 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                  isDark ? 'bg-[#0B141A] border-white/10' : 'bg-zinc-50 border-zinc-300'
                }`}
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-white text-xs font-bold shadow-md active:scale-[0.98]"
            >
              Save Contact
            </button>
          </form>
        </div>
      )}

      {/* ==================== CONFIRM DELETE CONTACT MODAL (2s LONG PRESS) ==================== */}
      {confirmDeleteContact && (
        <div className="absolute inset-0 z-[80] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-xs rounded-3xl p-4 shadow-2xl border space-y-3 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <WAAvatar
                mediaId={confirmDeleteContact.avatarMediaId}
                name={confirmDeleteContact.name}
                isGroup={confirmDeleteContact.isGroup}
                sizeClass="w-10 h-10"
                textClass="text-xs"
              />
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-rose-500 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 shrink-0" />
                  Delete {confirmDeleteContact.isGroup ? 'Group' : 'Contact'}?
                </h3>
                <p className="text-xs font-semibold truncate">{confirmDeleteContact.name}</p>
              </div>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              This will delete the {confirmDeleteContact.isGroup ? 'group' : 'contact'} and all chat messages permanently.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteContact(null)}
                className={`py-2.5 rounded-xl text-xs font-bold ${
                  isDark ? 'bg-white/10 hover:bg-white/15 text-zinc-200' : 'bg-zinc-200 hover:bg-zinc-300 text-zinc-800'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteContact}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md"
              >
                Are you sure
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== CONFIRM DELETE MESSAGE MODAL ==================== */}
      {confirmDeleteMessage && (
        <div className="absolute inset-0 z-[80] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className={`w-full max-w-xs rounded-3xl p-4 shadow-2xl border space-y-3 ${
              isDark ? 'bg-[#1F2C34] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
            }`}
          >
            <div className="flex items-center gap-2 text-rose-500">
              <Trash2 className="w-4 h-4 shrink-0" />
              <h3 className="text-sm font-bold">Delete Message?</h3>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              &ldquo;{getMessagePreviewText(confirmDeleteMessage.message)}&rdquo;
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteMessage(null)}
                className={`py-2.5 rounded-xl text-xs font-bold ${
                  isDark ? 'bg-white/10 hover:bg-white/15 text-zinc-200' : 'bg-zinc-200 hover:bg-zinc-300 text-zinc-800'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteMessage}
                className="py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-md"
              >
                Are you sure
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== IMAGE LIGHTBOX ==================== */}
      {lightboxState && lightboxState.urls[lightboxState.index] && (
        <div
          onClick={() => setLightboxState(null)}
          className="absolute inset-0 z-[90] bg-black/95 flex flex-col p-4 pt-12"
        >
          {/* Top Bar (z-30 in flow so it can never be covered by the image container) */}
          <div
            className="relative z-30 w-full flex items-center justify-between pb-2 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxState.urls.length > 1 ? (
              <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-xs font-semibold">
                {lightboxState.index + 1} / {lightboxState.urls.length}
              </span>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxState(null);
              }}
              className="w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 active:scale-95 text-white flex items-center justify-center cursor-pointer transition"
              aria-label="Close photo viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative z-10 w-full flex-1 min-h-0 flex items-center justify-center">
            {lightboxState.urls.length > 1 && lightboxState.index > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxState((prev) =>
                    prev ? { ...prev, index: Math.max(0, prev.index - 1) } : null
                  );
                }}
                aria-label="Previous photo"
                className="absolute left-0 z-20 w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center active:scale-90 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={lightboxState.urls[lightboxState.index]}
              alt={`Full view ${lightboxState.index + 1}`}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[72vh] object-contain rounded-lg"
            />

            {lightboxState.urls.length > 1 &&
              lightboxState.index < lightboxState.urls.length - 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: Math.min(prev.urls.length - 1, prev.index + 1),
                          }
                        : null
                    );
                  }}
                  aria-label="Next photo"
                  className="absolute right-0 z-20 w-9 h-9 rounded-full bg-white/20 text-white flex items-center justify-center active:scale-90 cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
          </div>

          {lightboxState.urls.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative z-20 flex items-center justify-center gap-1.5 overflow-x-auto max-w-full pb-4 pt-2 shrink-0 no-scrollbar"
            >
              {lightboxState.urls.map((u, idx) => (
                <button
                  key={`${u}-${idx}`}
                  type="button"
                  onClick={() =>
                    setLightboxState((prev) => (prev ? { ...prev, index: idx } : null))
                  }
                  className={`w-11 h-11 rounded-md overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    idx === lightboxState.index
                      ? 'border-emerald-400 scale-105'
                      : 'border-transparent opacity-60'
                  }`}
                >
                  <img src={u} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==================== TOOLS.COM CONTACT PICKER OVERLAY ==================== */}
      {pendingToolDispatch && activeAccount && (
        <div className="absolute inset-0 z-[95] bg-black/80 backdrop-blur-xs flex flex-col pt-12">
          <div
            className={`flex-1 flex flex-col rounded-t-3xl overflow-hidden ${
              isDark ? 'bg-[#111B21] text-white' : 'bg-white text-zinc-900'
            }`}
          >
            <div
              className={`px-4 py-3 border-b flex items-center justify-between ${
                isDark ? 'border-white/10' : 'border-zinc-200'
              }`}
            >
              <div>
                <p className="text-sm font-bold">
                  {pendingToolDispatch.kind === 'video_call'
                    ? 'Send Video Call'
                    : pendingToolDispatch.kind === 'audio'
                    ? 'Send Audio'
                    : 'Send Video Edit'}
                </p>
                <p className={`text-[11px] ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                  {pendingToolDispatch.kind === 'video_call'
                    ? 'Select 1 contact to send to'
                    : 'Select one or multiple contacts'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearPendingToolDispatch();
                  setPendingToolDispatchState(null);
                }}
                className="text-xs font-semibold text-rose-500 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-white/5 px-3 py-2">
              {contacts.map((c) => {
                const selected = toolSelectedContactIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      if (pendingToolDispatch.kind === 'video_call') {
                        setToolSelectedContactIds([c.id]);
                      } else {
                        setToolSelectedContactIds((prev) =>
                          prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                        );
                      }
                    }}
                    className={`w-full py-2.5 px-2 rounded-xl flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                      selected
                        ? isDark
                          ? 'bg-emerald-500/15'
                          : 'bg-emerald-50'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <WAAvatar
                        mediaId={c.avatarMediaId}
                        name={c.name}
                        sizeClass="w-10 h-10"
                        textClass="text-xs"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{c.name}</p>
                        <p className={`text-[10.5px] truncate ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`}>
                          {c.phone}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : isDark
                          ? 'border-zinc-600'
                          : 'border-zinc-300'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`p-4 pb-7 border-t ${
                isDark ? 'border-white/10' : 'border-zinc-200'
              }`}
            >
              <button
                type="button"
                disabled={toolSelectedContactIds.length === 0}
                onClick={() => {
                  const payloadAttachment: ToolsChatAttachment =
                    pendingToolDispatch.kind === 'audio'
                      ? {
                          kind: 'audio',
                          platform: pendingToolDispatch.platform,
                          durationSec: pendingToolDispatch.durationSec,
                          customVoice: pendingToolDispatch.customVoice,
                          whatToSay: pendingToolDispatch.whatToSay,
                        }
                      : pendingToolDispatch.kind === 'video_call'
                      ? {
                          kind: 'video_call',
                          platform: 'WhatsApp',
                          durationSec: pendingToolDispatch.durationSec,
                          meName: pendingToolDispatch.meName,
                          receiverName: pendingToolDispatch.receiverName,
                          topic: pendingToolDispatch.topic,
                          description: pendingToolDispatch.description,
                        }
                      : {
                          kind: 'video_edit',
                          durationSec: pendingToolDispatch.durationSec,
                          pictureVaultKey: pendingToolDispatch.pictureVaultKey,
                          description: pendingToolDispatch.description,
                        };

                  toolSelectedContactIds.forEach((cid) => {
                    appendMessage(cid, 'user', {
                      type: 'text',
                      toolAttachment: payloadAttachment,
                    });
                  });

                  consumeToolUsageAfterDispatch(pendingToolDispatch);
                  const firstId = toolSelectedContactIds[0];
                  setPendingToolDispatchState(null);
                  setToolSelectedContactIds([]);
                  if (firstId) setActiveContactId(firstId);
                  setInlineNotice(
                    `Sent to ${toolSelectedContactIds.length} contact(s). Script sent to Mail.`
                  );
                }}
                className="w-full py-3 rounded-2xl bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  Send ({toolSelectedContactIds.length})
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== STATUS OVERLAYS & MODALS ==================== */}
      {showMyStatusList && (
        <WAMyStatusListScreen
          isDark={isDark}
          statuses={activeStatuses}
          nowMs={simNowMs}
          onBack={() => setShowMyStatusList(false)}
          onViewStatus={(statusId) =>
            setStatusViewerState({ ownerId: 'me', startStatusId: statusId })
          }
          onDeleteStatus={(statusId) => {
            const target = statuses.find((s) => s.id === statusId);
            setStatuses((prev) => prev.filter((s) => s.id !== statusId));
            if (target?.mediaId) {
              void deleteWAMedia(target.mediaId).catch(() => {});
            }
          }}
          onAddMyStatus={(directType) => {
            setStatusComposerState({
              targetMode: 'me',
              initialStep: directType || 'choose_type',
            });
          }}
        />
      )}

      {statusComposerState && (
        <WAStatusComposerModal
          targetMode={statusComposerState.targetMode}
          initialStep={statusComposerState.initialStep}
          contacts={contacts}
          onClose={() => setStatusComposerState(null)}
          onPost={async (payload: {
            ownerId: string;
            type: WAStatusType;
            text?: string;
            caption?: string;
            file?: File;
            durationSec?: number;
            bgColor?: string;
            fontStyle?: string;
          }) => {
            let mediaId: string | undefined;
            if (payload.file && (payload.type === 'image' || payload.type === 'video')) {
              const id = `wa_status_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
              await saveWAMedia(id, payload.file);
              mediaId = id;
            }
            const now = getSimulatedTime();
            const newItem: WAStatusItem = {
              id: `wa_st_${now}_${Math.random().toString(36).slice(2, 7)}`,
              ownerId: payload.ownerId,
              type: payload.type,
              text: payload.text,
              caption: payload.caption,
              mediaId,
              mimeType: payload.file?.type,
              durationSec: payload.durationSec,
              bgColor: payload.bgColor,
              fontStyle: payload.fontStyle,
              createdAt: now,
              views: [],
              likes: [],
              replies: [],
              viewedByMe: payload.ownerId === 'me',
              likedByMe: false,
            };
            setStatuses((prev) => [newItem, ...filterActiveStatuses(prev, now)]);
            const label =
              payload.ownerId === 'me'
                ? 'My status'
                : contacts.find((c) => c.id === payload.ownerId)?.name || 'Contact';
            addLog?.(`WhatsApp Status: Posted ${payload.type} status for ${label}`);
            if (payload.ownerId !== 'me') {
              onTriggerNotification?.('WhatsApp', label, `Posted a new ${payload.type} status`);
            }
          }}
        />
      )}

      {statusViewerState && (() => {
        const ownerId = statusViewerState.ownerId;
        const ownerStatuses = activeStatuses.filter((s) => s.ownerId === ownerId);
        const ownerContact =
          ownerId === 'me' ? null : contacts.find((c) => c.id === ownerId);
        const ownerName = ownerId === 'me' ? 'My status' : ownerContact?.name || 'Contact';
        const ownerAvatar =
          ownerId === 'me' ? activeAccount?.avatarMediaId : ownerContact?.avatarMediaId;
        if (ownerStatuses.length === 0) return null;
        return (
          <WAStatusViewerModal
            ownerId={ownerId}
            ownerName={ownerName}
            ownerAvatarMediaId={ownerAvatar}
            statuses={ownerStatuses}
            contacts={contacts}
            initialStatusId={statusViewerState.startStatusId}
            nowMs={simNowMs}
            onClose={() => setStatusViewerState(null)}
            onMarkViewedByMe={(statusId) => {
              setStatuses((prev) =>
                prev.map((s) => (s.id === statusId ? { ...s, viewedByMe: true } : s))
              );
            }}
            onToggleLikeByMe={(statusId) => {
              setStatuses((prev) =>
                prev.map((s) => (s.id === statusId ? { ...s, likedByMe: !s.likedByMe } : s))
              );
            }}
            onReplyAsMe={(status, text) => {
              if (status.ownerId === 'me') return;
              const owner = contacts.find((c) => c.id === status.ownerId);
              const meta = buildStatusReplyMeta(status, owner?.name || 'Contact');
              appendMessage(status.ownerId, 'user', {
                type: 'text',
                text,
                statusReply: meta,
              });
              addLog?.(`WhatsApp: Replied to ${owner?.name || 'contact'}'s status`);
            }}
            onDeleteStatus={(statusId) => {
              const target = statuses.find((s) => s.id === statusId);
              setStatuses((prev) => prev.filter((s) => s.id !== statusId));
              if (target?.mediaId) {
                void deleteWAMedia(target.mediaId).catch(() => {});
              }
            }}
            onJumpToChat={(contactId) => {
              setStatusViewerState(null);
              setShowMyStatusList(false);
              setActiveMainTab('chats');
              handleSelectContact(contactId);
            }}
          />
        );
      })()}

      {contactStatusActionModal && (
        <WAContactStatusActionModal
          action={contactStatusActionModal}
          contacts={contacts}
          myStatuses={activeStatuses.filter((s) => s.ownerId === 'me')}
          nowMs={simNowMs}
          onClose={() => setContactStatusActionModal(null)}
          onConfirm={({ action, contactId, statusIds, replyText }) => {
            const now = getSimulatedTime();
            const contact = contacts.find((c) => c.id === contactId);
            if (!contact) return;

            if (action === 'view') {
              setStatuses((prev) =>
                prev.map((s) => {
                  if (!statusIds.includes(s.id)) return s;
                  if (s.views.some((v) => v.contactId === contactId)) return s;
                  return {
                    ...s,
                    views: [...s.views, { contactId, viewedAt: now }],
                  };
                })
              );
            } else if (action === 'like') {
              setStatuses((prev) =>
                prev.map((s) => {
                  if (!statusIds.includes(s.id)) return s;
                  const nextViews = s.views.some((v) => v.contactId === contactId)
                    ? s.views
                    : [...s.views, { contactId, viewedAt: now }];
                  const nextLikes = s.likes.some((l) => l.contactId === contactId)
                    ? s.likes
                    : [...s.likes, { contactId, likedAt: now }];
                  return { ...s, views: nextViews, likes: nextLikes };
                })
              );
            } else if (action === 'reply' && replyText) {
              const targetStatusId = statusIds[0];
              const targetStatus = activeStatuses.find((s) => s.id === targetStatusId);
              if (!targetStatus) return;

              setStatuses((prev) =>
                prev.map((s) => {
                  if (s.id !== targetStatusId) return s;
                  const nextViews = s.views.some((v) => v.contactId === contactId)
                    ? s.views
                    : [...s.views, { contactId, viewedAt: now }];
                  return {
                    ...s,
                    views: nextViews,
                    replies: [
                      ...s.replies,
                      {
                        id: `wa_srep_${now}_${Math.random().toString(36).slice(2, 6)}`,
                        contactId,
                        contactName: contact.name,
                        text: replyText,
                        createdAt: now,
                      },
                    ],
                  };
                })
              );

              appendMessage(
                contactId,
                'contact',
                {
                  type: 'text',
                  text: replyText,
                  statusReply: buildStatusReplyMeta(targetStatus, 'You'),
                },
                { markAsUnread: true }
              );
              onTriggerNotification?.('WhatsApp', contact.name, `Replied to your status: ${replyText}`);
            }
          }}
        />
      )}
    </div>
  );
};
