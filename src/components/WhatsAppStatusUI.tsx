import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Palette,
  Pencil,
  Phone,
  Play,
  Plus,
  Search,
  Send,
  Store,
  Trash2,
  UserPlus,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getWAMediaUrl } from '../lib/whatsappMediaDb';
import {
  STATUS_BG_COLORS,
  STATUS_FONT_STYLES,
  WAStatusItem,
  WAStatusReplyMeta,
  WAStatusType,
  formatStatusDuration,
  formatStatusUploadTime,
  getOwnerStatusRingState,
} from '../lib/whatsappStatus';

export interface WAStatusContactRef {
  id: string;
  name: string;
  phone?: string;
  avatarMediaId?: string;
  isGroup?: boolean;
}

export const WAStatusRingIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d="M12 3a9 9 0 0 1 8.48 6" />
    <path d="M20.48 15A9 9 0 0 1 12 21" />
    <path d="M3.52 15A9 9 0 0 0 9 20.48" />
    <path d="M3.52 9A9 9 0 0 1 9 3.52" />
    <circle cx="12" cy="12" r="3.2" />
  </svg>
);

export const WAStatusAvatarCircle: React.FC<{
  mediaId?: string;
  name: string;
  sizeClass?: string;
  ringState?: 'none' | 'unviewed' | 'viewed';
  showHeartBadge?: boolean;
  showPlusBadge?: boolean;
}> = ({
  mediaId,
  name,
  sizeClass = 'w-11 h-11',
  ringState = 'none',
  showHeartBadge = false,
  showPlusBadge = false,
}) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!mediaId) {
      setUrl(null);
      return;
    }
    getWAMediaUrl(mediaId).then((res) => {
      if (active) setUrl(res);
    });
    return () => {
      active = false;
    };
  }, [mediaId]);

  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase() || '?';

  const ringClass =
    ringState === 'unviewed'
      ? 'p-[2px] ring-2 ring-[#25D366] bg-[#0B141A]'
      : ringState === 'viewed'
      ? 'p-[2px] ring-2 ring-zinc-500 bg-[#0B141A]'
      : '';

  return (
    <div className={`relative inline-flex items-center justify-center rounded-full shrink-0 ${ringClass}`}>
      {url ? (
        <img
          src={url}
          alt={name}
          className={`${sizeClass} rounded-full object-cover bg-zinc-700`}
        />
      ) : (
        <div
          className={`${sizeClass} rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white font-bold text-xs select-none`}
        >
          {initials}
        </div>
      )}
      {showHeartBadge && (
        <span className="absolute -bottom-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-[#0B141A] flex items-center justify-center">
          <Heart className="w-3.5 h-3.5 text-[#25D366] fill-[#25D366]" />
        </span>
      )}
      {showPlusBadge && (
        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#25D366] border-2 border-[#0B141A] text-zinc-950 flex items-center justify-center shadow">
          <Plus className="w-3 h-3 stroke-[3]" />
        </span>
      )}
    </div>
  );
};

export const WAStatusThumbnail: React.FC<{
  status: Pick<WAStatusItem, 'type' | 'mediaId' | 'text' | 'bgColor' | 'fontStyle'>;
  className?: string;
  textClassName?: string;
}> = ({ status, className = 'w-12 h-12 rounded-full', textClassName = 'text-[9px]' }) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (status.type === 'text' || !status.mediaId) {
      setUrl(null);
      return;
    }
    getWAMediaUrl(status.mediaId).then((res) => {
      if (active) setUrl(res);
    });
    return () => {
      active = false;
    };
  }, [status.mediaId, status.type]);

  if (status.type === 'text') {
    const fontClass =
      STATUS_FONT_STYLES.find((f) => f.id === status.fontStyle)?.className || 'font-sans';
    return (
      <div
        className={`${className} flex items-center justify-center p-1.5 text-center text-white overflow-hidden select-none`}
        style={{ backgroundColor: status.bgColor || STATUS_BG_COLORS[0] }}
      >
        <span className={`${textClassName} ${fontClass} leading-tight line-clamp-3 break-words`}>
          {status.text || ''}
        </span>
      </div>
    );
  }

  if (status.type === 'video') {
    return (
      <div className={`${className} bg-zinc-900 overflow-hidden relative flex items-center justify-center`}>
        {url ? (
          <video
            src={url}
            muted
            playsInline
            preload="metadata"
            className="w-full h-full object-cover"
          />
        ) : (
          <Video className="w-4 h-4 text-zinc-400" />
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-black/20">
          <Play className="w-3.5 h-3.5 text-white fill-white/80 drop-shadow" />
        </span>
      </div>
    );
  }

  return (
    <div className={`${className} bg-zinc-800 overflow-hidden flex items-center justify-center`}>
      {url ? (
        <img src={url} alt="" className="w-full h-full object-cover" />
      ) : (
        <ImageIcon className="w-4 h-4 text-zinc-400" />
      )}
    </div>
  );
};

// Matches WhatsApp status reply cards (screenshots 10, 11, 12)
export const WAStatusReplyBubbleCard: React.FC<{
  reply: WAStatusReplyMeta;
  isOwnBubble: boolean;
  darkText: boolean;
  onClick?: () => void;
}> = ({ reply, isOwnBubble, darkText, onClick }) => {
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (reply.type === 'text' || !reply.mediaId) {
      setThumbUrl(null);
      return;
    }
    getWAMediaUrl(reply.mediaId).then((res) => {
      if (active) setThumbUrl(res);
    });
    return () => {
      active = false;
    };
  }, [reply.mediaId, reply.type]);

  const accent =
    reply.accentColor ||
    (reply.type === 'video' ? '#a78bfa' : reply.type === 'image' ? '#ef4444' : '#f4f4f5');

  const headerName = reply.ownerId === 'me' ? 'You' : reply.ownerName;

  const containerBg = darkText
    ? 'bg-black/8 hover:bg-black/12'
    : isOwnBubble
    ? 'bg-black/22 hover:bg-black/28'
    : 'bg-black/28 hover:bg-black/35';

  return (
    <button
      type="button"
      onClick={(e) => {
        if (!onClick) return;
        e.stopPropagation();
        onClick();
      }}
      className={`w-full mb-1.5 rounded-lg overflow-hidden flex items-stretch text-left transition ${containerBg} ${
        onClick ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      <div className="w-[4px] shrink-0" style={{ backgroundColor: accent }} />
      <div className="flex-1 min-w-0 px-2.5 py-1.5 flex flex-col justify-center">
        <p
          className="text-[11px] font-bold leading-tight truncate"
          style={{ color: darkText ? '#065f46' : accent }}
        >
          {headerName} • Status
        </p>
        {reply.type === 'video' ? (
          <p
            className={`text-[10.5px] leading-snug mt-0.5 flex items-center gap-1 truncate ${
              darkText ? 'text-zinc-700' : 'text-white/75'
            }`}
          >
            <Video className="w-3 h-3 shrink-0 opacity-85" />
            <span className="truncate">
              {reply.caption
                ? reply.caption
                : `Video (${formatStatusDuration(reply.durationSec)})`}
            </span>
          </p>
        ) : reply.type === 'image' ? (
          <p
            className={`text-[10.5px] leading-snug mt-0.5 flex items-center gap-1 truncate ${
              darkText ? 'text-zinc-700' : 'text-white/75'
            }`}
          >
            <ImageIcon className="w-3 h-3 shrink-0 opacity-85" />
            <span className="truncate">{reply.caption || 'Photo'}</span>
          </p>
        ) : (
          <p
            className={`text-[10.5px] leading-snug mt-0.5 line-clamp-2 break-words ${
              darkText ? 'text-zinc-700' : 'text-white/75'
            }`}
          >
            {reply.text || 'Text status'}
          </p>
        )}
      </div>

      {reply.type !== 'text' && (
        <div className="w-12 h-12 shrink-0 bg-zinc-900 overflow-hidden flex items-center justify-center">
          {thumbUrl ? (
            reply.type === 'video' ? (
              <video
                src={thumbUrl}
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-cover"
              />
            ) : (
              <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
            )
          ) : reply.type === 'video' ? (
            <Video className="w-4 h-4 text-zinc-400" />
          ) : (
            <ImageIcon className="w-4 h-4 text-zinc-400" />
          )}
        </div>
      )}
    </button>
  );
};

// Bottom Navigation Bar matching Screenshot 1 (Chats, Calls, Updates, Tools)
export const WAStatusBottomNav: React.FC<{
  activeTab: 'chats' | 'updates';
  onSelectTab: (tab: 'chats' | 'updates') => void;
  totalUnread: number;
  hasUnviewedContactStatus: boolean;
  isDark: boolean;
}> = ({ activeTab, onSelectTab, totalUnread, hasUnviewedContactStatus, isDark }) => {
  const pillBg = isDark ? 'bg-[#103629] text-emerald-300' : 'bg-emerald-100 text-emerald-800';
  const idleText = isDark ? 'text-zinc-300' : 'text-zinc-600';

  return (
    <div
      className={`shrink-0 px-2 pt-2 pb-4 border-t grid grid-cols-4 items-center select-none ${
        isDark ? 'bg-[#0B141A] border-white/10 text-white' : 'bg-white border-zinc-200 text-zinc-900'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelectTab('chats')}
        className="flex flex-col items-center gap-0.5 cursor-pointer"
      >
        <span
          className={`relative px-4 py-1 rounded-full flex items-center justify-center transition ${
            activeTab === 'chats' ? pillBg : idleText
          }`}
        >
          <MessageSquare className="w-4.5 h-4.5" />
          {totalUnread > 0 && (
            <span className="absolute -top-1 -right-0.5 min-w-[17px] h-[16px] px-1 rounded-full bg-[#25D366] text-zinc-950 text-[9.5px] font-extrabold flex items-center justify-center leading-none">
              {totalUnread > 99 ? '99+' : totalUnread}
            </span>
          )}
        </span>
        <span className={`text-[10px] font-semibold ${activeTab === 'chats' ? 'text-white' : idleText}`}>
          {activeTab === 'chats' && !isDark ? (
            <span className="text-zinc-900 font-bold">Chats</span>
          ) : (
            'Chats'
          )}
        </span>
      </button>

      <button
        type="button"
        disabled
        className="flex flex-col items-center gap-0.5 opacity-60 cursor-default"
      >
        <span className={`px-4 py-1 rounded-full flex items-center justify-center ${idleText}`}>
          <Phone className="w-4.5 h-4.5" />
        </span>
        <span className={`text-[10px] font-semibold ${idleText}`}>Calls</span>
      </button>

      <button
        type="button"
        onClick={() => onSelectTab('updates')}
        className="flex flex-col items-center gap-0.5 cursor-pointer"
      >
        <span
          className={`relative px-4 py-1 rounded-full flex items-center justify-center transition ${
            activeTab === 'updates' ? pillBg : idleText
          }`}
        >
          <WAStatusRingIcon className="w-4.5 h-4.5" />
          {hasUnviewedContactStatus && activeTab !== 'updates' && (
            <span className="w-2 h-2 rounded-full bg-[#25D366] absolute top-1 right-2.5" />
          )}
        </span>
        <span
          className={`text-[10px] font-semibold ${
            activeTab === 'updates'
              ? isDark
                ? 'text-white font-bold'
                : 'text-zinc-900 font-bold'
              : idleText
          }`}
        >
          Updates
        </span>
      </button>

      <button
        type="button"
        disabled
        className="flex flex-col items-center gap-0.5 opacity-60 cursor-default"
      >
        <span className={`px-4 py-1 rounded-full flex items-center justify-center ${idleText}`}>
          <Store className="w-4.5 h-4.5" />
        </span>
        <span className={`text-[10px] font-semibold ${idleText}`}>Tools</span>
      </button>
    </div>
  );
};

// Updates Tab Screen (Screenshot 2 style, blank below Status — NO Channels!)
export const WAStatusUpdatesTab: React.FC<{
  isDark: boolean;
  myProfile: { name: string; avatarMediaId?: string };
  contacts: WAStatusContactRef[];
  statuses: WAStatusItem[];
  nowMs: number;
  onOpenMyStatusList: () => void;
  onOpenAddMyStatus: () => void;
  onOpenAddContactStatus: () => void;
  onViewOwnerStatuses: (ownerId: string, startStatusId?: string) => void;
  onOpenContactAction: (action: 'view' | 'like' | 'reply') => void;
}> = ({
  isDark,
  myProfile,
  contacts,
  statuses,
  nowMs,
  onOpenMyStatusList,
  onOpenAddMyStatus,
  onOpenAddContactStatus,
  onViewOwnerStatuses,
  onOpenContactAction,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');

  const myStatuses = statuses
    .filter((s) => s.ownerId === 'me')
    .sort((a, b) => b.createdAt - a.createdAt);
  const latestMyStatus = myStatuses[0] || null;

  const nonGroupContacts = contacts.filter((c) => !c.isGroup);
  const query = searchText.trim().toLowerCase();

  const contactStatusGroups = nonGroupContacts
    .map((contact) => {
      const list = statuses
        .filter((s) => s.ownerId === contact.id)
        .sort((a, b) => b.createdAt - a.createdAt);
      if (list.length === 0) return null;
      const ringState = getOwnerStatusRingState(statuses, contact.id, nowMs);
      return {
        contact,
        statuses: list,
        latest: list[0],
        ringState,
      };
    })
    .filter((g): g is NonNullable<typeof g> => g !== null)
    .filter((g) => !query || g.contact.name.toLowerCase().includes(query))
    .sort((a, b) => {
      // Unviewed first, then most recent
      if (a.ringState === 'unviewed' && b.ringState !== 'unviewed') return -1;
      if (b.ringState === 'unviewed' && a.ringState !== 'unviewed') return 1;
      return b.latest.createdAt - a.latest.createdAt;
    });

  return (
    <div
      className={`flex-1 flex flex-col min-h-0 relative ${
        isDark ? 'bg-[#0B141A] text-white' : 'bg-white text-zinc-900'
      }`}
    >
      {/* Header */}
      <div className="pt-12 px-4 pb-2.5 flex items-center justify-between relative shrink-0">
        {searchOpen ? (
          <div
            className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-full ${
              isDark ? 'bg-[#202C33]' : 'bg-zinc-100'
            }`}
          >
            <Search className="w-4 h-4 text-zinc-400 shrink-0" />
            <input
              type="text"
              autoFocus
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search statuses..."
              className="flex-1 bg-transparent text-xs focus:outline-none placeholder:text-zinc-400"
            />
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setSearchOpen(false);
              }}
              className="text-zinc-400 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <h1 className="text-[20px] font-bold tracking-tight">Updates</h1>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                  isDark ? 'hover:bg-white/10 text-zinc-200' : 'hover:bg-zinc-100 text-zinc-700'
                }`}
                aria-label="Search statuses"
              >
                <Search className="w-4.5 h-4.5" />
              </button>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer ${
                    isDark ? 'hover:bg-white/10 text-zinc-200' : 'hover:bg-zinc-100 text-zinc-700'
                  }`}
                  aria-label="Status actions menu"
                >
                  <MoreVertical className="w-4.5 h-4.5" />
                </button>
                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setMenuOpen(false)}
                    />
                    <div
                      className={`absolute right-0 top-9 w-52 rounded-2xl shadow-2xl border py-1.5 z-50 ${
                        isDark
                          ? 'bg-[#202C33] border-white/10 text-white'
                          : 'bg-white border-zinc-200 text-zinc-900'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenContactAction('view');
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 cursor-pointer ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <Eye className="w-4 h-4 text-[#25D366]" />
                        Contact view status
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenContactAction('like');
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 cursor-pointer ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <Heart className="w-4 h-4 text-[#25D366]" />
                        Contact like status
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onOpenContactAction('reply');
                        }}
                        className={`w-full px-3.5 py-2.5 text-left text-xs font-medium flex items-center gap-2.5 cursor-pointer ${
                          isDark ? 'hover:bg-white/10' : 'hover:bg-zinc-100'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4 text-[#25D366]" />
                        Contact reply status
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Main Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 pt-1 pb-28">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[15px] font-bold">Status</h2>
          <span className="text-[10px] text-zinc-400">24h disappearing</span>
        </div>

        {/* Horizontal Status Cards Carousel (matching Screenshot 2) */}
        <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {/* My Status Card */}
          <button
            type="button"
            onClick={() => {
              if (myStatuses.length > 0) {
                onOpenMyStatusList();
              } else {
                onOpenAddMyStatus();
              }
            }}
            className={`w-[88px] h-[138px] rounded-2xl shrink-0 relative overflow-hidden border text-left flex flex-col justify-between p-2 cursor-pointer active:scale-[0.98] transition ${
              isDark ? 'bg-[#1C2830] border-white/10' : 'bg-zinc-100 border-zinc-200'
            }`}
          >
            {latestMyStatus && (
              <div className="absolute inset-0">
                <WAStatusThumbnail
                  status={latestMyStatus}
                  className="w-full h-full"
                  textClassName="text-[9.5px]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25" />
              </div>
            )}

            <div className="relative z-10">
              <WAStatusAvatarCircle
                mediaId={myProfile.avatarMediaId}
                name={myProfile.name}
                sizeClass="w-9 h-9"
                ringState={myStatuses.length > 0 ? 'unviewed' : 'none'}
                showPlusBadge
              />
            </div>

            <div className="relative z-10">
              <p
                className={`text-[10.5px] font-bold leading-tight truncate ${
                  latestMyStatus ? 'text-white drop-shadow' : isDark ? 'text-white' : 'text-zinc-900'
                }`}
              >
                My status
              </p>
              {myStatuses.length > 0 && (
                <p className="text-[8.5px] text-white/80 leading-tight mt-0.5 truncate">
                  {myStatuses.length} {myStatuses.length === 1 ? 'update' : 'updates'}
                </p>
              )}
            </div>
          </button>

          {/* Contact Status Cards */}
          {contactStatusGroups.map(({ contact, statuses: cList, latest, ringState }) => (
            <button
              key={contact.id}
              type="button"
              onClick={() => onViewOwnerStatuses(contact.id)}
              className={`w-[88px] h-[138px] rounded-2xl shrink-0 relative overflow-hidden border text-left flex flex-col justify-between p-2 cursor-pointer active:scale-[0.98] transition ${
                isDark ? 'bg-[#1C2830] border-white/10' : 'bg-zinc-100 border-zinc-200'
              }`}
            >
              <div className="absolute inset-0">
                <WAStatusThumbnail
                  status={latest}
                  className="w-full h-full"
                  textClassName="text-[9.5px]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-black/15 to-black/25" />
              </div>

              <div className="relative z-10">
                <WAStatusAvatarCircle
                  mediaId={contact.avatarMediaId}
                  name={contact.name}
                  sizeClass="w-9 h-9"
                  ringState={ringState}
                />
              </div>

              <div className="relative z-10">
                <p className="text-[10.5px] font-bold text-white leading-tight line-clamp-2 drop-shadow">
                  {contact.name}
                </p>
                {cList.length > 1 && (
                  <p className="text-[8px] text-white/80 mt-0.5">{cList.length} updates</p>
                )}
              </div>
            </button>
          ))}
        </div>

        {/* Intentionally blank below Status — Channels removed per user request */}
      </div>

      {/* Two Add Buttons (Add Status for Contact & Add Status for Yourself) */}
      <div className="absolute right-3.5 bottom-4 flex flex-col items-end gap-2.5 z-20">
        <button
          type="button"
          onClick={onOpenAddContactStatus}
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl shadow-lg border text-[11px] font-bold active:scale-95 transition cursor-pointer ${
            isDark
              ? 'bg-[#202C33] border-white/10 text-white hover:bg-[#2a3942]'
              : 'bg-zinc-100 border-zinc-200 text-zinc-900 hover:bg-zinc-200'
          }`}
          title="Add status for a contact"
        >
          <UserPlus className="w-4 h-4 text-[#25D366]" />
          <span>Contact status</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddMyStatus}
          className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-zinc-950 shadow-xl text-[11.5px] font-extrabold active:scale-95 transition cursor-pointer"
          title="Add status for yourself"
        >
          <Plus className="w-4 h-4 stroke-[3]" />
          <span>My status</span>
        </button>
      </div>
    </div>
  );
};

// My Status List View (matching Screenshot 3)
export const WAMyStatusListScreen: React.FC<{
  isDark: boolean;
  statuses: WAStatusItem[];
  nowMs: number;
  onBack: () => void;
  onViewStatus: (statusId: string) => void;
  onDeleteStatus: (statusId: string) => void;
  onAddMyStatus: (directType?: 'text' | 'media') => void;
}> = ({
  isDark,
  statuses,
  nowMs,
  onBack,
  onViewStatus,
  onDeleteStatus,
  onAddMyStatus,
}) => {
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const myStatuses = statuses
    .filter((s) => s.ownerId === 'me')
    .sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col ${
        isDark ? 'bg-[#0B141A] text-white' : 'bg-white text-zinc-900'
      }`}
    >
      <div
        className={`pt-12 px-3 pb-3 border-b flex items-center gap-2 shrink-0 ${
          isDark ? 'border-white/10' : 'border-zinc-200'
        }`}
      >
        <button
          type="button"
          onClick={onBack}
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h2 className="text-[16px] font-bold">My status</h2>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-white/5 pb-28">
        {myStatuses.length === 0 ? (
          <div className="py-16 px-6 text-center text-xs text-zinc-400">
            No active statuses. Tap + below to share a photo, video, or text status.
          </div>
        ) : (
          myStatuses.map((s) => (
            <div
              key={s.id}
              onClick={() => onViewStatus(s.id)}
              className={`px-4 py-3 flex items-center gap-3 cursor-pointer relative ${
                isDark ? 'hover:bg-white/5' : 'hover:bg-zinc-50'
              }`}
            >
              <WAStatusThumbnail status={s} className="w-11 h-11 rounded-full shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-bold">
                    {s.views.length} {s.views.length === 1 ? 'view' : 'views'}
                  </span>
                  {s.likes.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#25D366]">
                      · <Heart className="w-3.5 h-3.5 fill-[#25D366] text-[#25D366]" />
                      {s.likes.length}
                    </span>
                  )}
                  {s.replies.length > 0 && (
                    <span className="text-[10.5px] text-emerald-400 font-semibold">
                      · {s.replies.length} {s.replies.length === 1 ? 'reply' : 'replies'}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                  {formatStatusUploadTime(s.createdAt, nowMs)}
                  {s.type === 'text' && s.text ? ` · ${s.text}` : s.caption ? ` · ${s.caption}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenRowMenuId((prev) => (prev === s.id ? null : s.id));
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 text-zinc-400 cursor-pointer shrink-0"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
              {openRowMenuId === s.id && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenRowMenuId(null);
                    }}
                  />
                  <div
                    className={`absolute right-4 top-12 w-36 rounded-xl shadow-2xl border py-1 z-50 ${
                      isDark
                        ? 'bg-[#202C33] border-white/10 text-white'
                        : 'bg-white border-zinc-200 text-zinc-900'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenRowMenuId(null);
                        onViewStatus(s.id);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium hover:bg-white/10 flex items-center gap-2 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenRowMenuId(null);
                        onDeleteStatus(s.id);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium text-rose-500 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))
        )}

        <p className="px-6 py-4 text-center text-[10.5px] text-zinc-400 leading-relaxed">
          Your statuses are <span className="text-[#25D366] font-semibold">end-to-end encrypted</span>. They will disappear after 24 hours.
        </p>
      </div>

      {/* Floating Add Text / Media Buttons (matching Screenshot 3) */}
      <div className="absolute right-4 bottom-6 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => onAddMyStatus('text')}
          className={`w-10 h-10 rounded-xl shadow-lg flex items-center justify-center active:scale-95 transition cursor-pointer ${
            isDark ? 'bg-[#202C33] text-white' : 'bg-zinc-100 text-zinc-800 border border-zinc-200'
          }`}
          title="Add text status"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => onAddMyStatus('media')}
          className="w-12 h-12 rounded-2xl bg-[#25D366] text-zinc-950 shadow-xl flex items-center justify-center active:scale-95 transition cursor-pointer"
          title="Add photo or video status"
        >
          <Camera className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

// Composer Modal: Choose Contact (if contact mode) -> Choose Photo/Video or Text -> Compose & Post
export const WAStatusComposerModal: React.FC<{
  targetMode: 'me' | 'contact';
  initialStep?: 'choose_type' | 'text' | 'media';
  contacts: WAStatusContactRef[];
  onClose: () => void;
  onPost: (payload: {
    ownerId: string;
    type: WAStatusType;
    text?: string;
    caption?: string;
    file?: File;
    durationSec?: number;
    bgColor?: string;
    fontStyle?: string;
  }) => Promise<void>;
}> = ({ targetMode, initialStep, contacts, onClose, onPost }) => {
  const nonGroupContacts = contacts.filter((c) => !c.isGroup);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    targetMode === 'me' ? 'me' : null
  );
  const [step, setStep] = useState<'pick_contact' | 'choose_type' | 'text' | 'media'>(() => {
    if (targetMode === 'contact') return 'pick_contact';
    return initialStep || 'choose_type';
  });

  // Text status state
  const [textValue, setTextValue] = useState('');
  const [bgColor, setBgColor] = useState(STATUS_BG_COLORS[0]);
  const [fontIdx, setFontIdx] = useState(0);
  const [showPalette, setShowPalette] = useState(false);

  // Media status state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [caption, setCaption] = useState('');
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    if (initialStep === 'media' && targetMode === 'me') {
      // Delay slightly so ref is mounted
      const t = window.setTimeout(() => fileInputRef.current?.click(), 80);
      return () => window.clearTimeout(t);
    }
  }, [initialStep, targetMode]);

  useEffect(() => {
    return () => {
      if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    };
  }, [mediaPreviewUrl]);

  const targetOwnerName =
    selectedContactId === 'me'
      ? 'My status'
      : nonGroupContacts.find((c) => c.id === selectedContactId)?.name || 'Contact';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    const url = URL.createObjectURL(file);
    const isVid = file.type.startsWith('video/');
    setPickedFile(file);
    setMediaPreviewUrl(url);
    setMediaType(isVid ? 'video' : 'image');
    setVideoDuration(0);
    setStep('media');
    e.target.value = '';
  };

  const handleSubmitText = async () => {
    if (!selectedContactId || !textValue.trim() || posting) return;
    setPosting(true);
    try {
      await onPost({
        ownerId: selectedContactId,
        type: 'text',
        text: textValue.trim(),
        bgColor,
        fontStyle: STATUS_FONT_STYLES[fontIdx].id,
      });
      onClose();
    } finally {
      setPosting(false);
    }
  };

  const handleSubmitMedia = async () => {
    if (!selectedContactId || !pickedFile || posting) return;
    setPosting(true);
    try {
      await onPost({
        ownerId: selectedContactId,
        type: mediaType,
        file: pickedFile,
        caption: caption.trim() || undefined,
        durationSec: mediaType === 'video' ? videoDuration || undefined : undefined,
      });
      onClose();
    } finally {
      setPosting(false);
    }
  };

  const hiddenFileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*,video/*"
      className="hidden"
      onChange={handleFileChange}
    />
  );

  // Step 1 (contact mode): Pick which contact
  if (step === 'pick_contact') {
    return (
      <div className="absolute inset-0 z-50 bg-[#0B141A] text-white flex flex-col">
        {hiddenFileInput}
        <div className="pt-12 px-3 pb-3 border-b border-white/10 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-[15px] font-bold leading-tight">Select contact</h2>
            <p className="text-[10px] text-zinc-400">Choose who is posting this status</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {nonGroupContacts.length === 0 ? (
            <div className="py-16 px-6 text-center text-xs text-zinc-400">
              No contacts yet. Add a contact in Chats first.
            </div>
          ) : (
            nonGroupContacts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedContactId(c.id);
                  setStep('choose_type');
                }}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-white/5 text-left cursor-pointer"
              >
                <WAStatusAvatarCircle mediaId={c.avatarMediaId} name={c.name} sizeClass="w-10 h-10" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate">{c.name}</p>
                  <p className="text-[10px] text-zinc-400 truncate">{c.phone}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  // Step 2: Choose Photo/Video (real files) OR Text
  if (step === 'choose_type') {
    return (
      <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center">
        {hiddenFileInput}
        <div className="w-full bg-[#1F2C34] text-white rounded-t-3xl p-4 pb-8 border-t border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">
                {selectedContactId === 'me' ? 'Add My Status' : `Add Status for ${targetOwnerName}`}
              </h3>
              <p className="text-[10.5px] text-zinc-400">
                Choose media from your device or write a text status
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-4 rounded-2xl bg-[#25D366]/15 border border-[#25D366]/40 hover:bg-[#25D366]/25 flex flex-col items-center gap-2 transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-[#25D366] text-zinc-950 flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">Photo or Video</span>
              <span className="text-[9.5px] text-zinc-300">From your files</span>
            </button>

            <button
              type="button"
              onClick={() => setStep('text')}
              className="p-4 rounded-2xl bg-sky-500/15 border border-sky-400/40 hover:bg-sky-500/25 flex flex-col items-center gap-2 transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full bg-sky-500 text-white flex items-center justify-center">
                <Pencil className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">Text Status</span>
              <span className="text-[9.5px] text-zinc-300">Colored canvas</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Step 3a: Text Status Composer (exact match to Screenshots 5, 6, 7)
  if (step === 'text') {
    const activeFont = STATUS_FONT_STYLES[fontIdx];
    return (
      <div
        className="absolute inset-0 z-50 flex flex-col text-white transition-colors duration-200"
        style={{ backgroundColor: bgColor }}
      >
        {hiddenFileInput}
        {/* Top bar */}
        <div className="pt-12 px-4 pb-2 flex items-center justify-between shrink-0">
          {showPalette ? (
            <button
              type="button"
              onClick={() => setShowPalette(false)}
              className="px-4 py-1.5 rounded-full bg-white text-zinc-900 text-xs font-bold shadow cursor-pointer"
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-black/30 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFontIdx((i) => (i + 1) % STATUS_FONT_STYLES.length)}
              className="w-9 h-9 rounded-full bg-black/30 flex items-center justify-center text-sm font-bold cursor-pointer"
              title="Change font style"
            >
              Aa
            </button>
            <button
              type="button"
              onClick={() => setShowPalette((v) => !v)}
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                showPalette ? 'bg-white text-zinc-900' : 'bg-black/30 text-white'
              }`}
              title="Background color"
            >
              <Palette className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Center Editable Text */}
        <div className="flex-1 flex items-center justify-center px-6">
          <textarea
            value={textValue}
            onChange={(e) => setTextValue(e.target.value)}
            placeholder="Type a status"
            rows={4}
            autoFocus
            className={`w-full bg-transparent text-white placeholder:text-white/60 text-center text-3xl leading-snug resize-none focus:outline-none ${activeFont.className}`}
          />
        </div>

        {/* Color Swatches Row (when Palette open — matches Screenshot 5!) */}
        {showPalette && (
          <div className="px-3 pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {STATUS_BG_COLORS.map((hex) => {
              const isSelected = hex === bgColor;
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setBgColor(hex)}
                  className={`w-8 h-8 rounded-full shrink-0 border-2 flex items-center justify-center cursor-pointer transition ${
                    isSelected ? 'border-white scale-110' : 'border-white/40'
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {isSelected && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom Send Bar */}
        <div className="px-3 py-3 pb-6 bg-black/25 flex items-center justify-between gap-2 shrink-0">
          <div className="px-3 py-1.5 rounded-full bg-black/40 flex items-center gap-1.5 text-[11px] font-semibold truncate">
            <WAStatusRingIcon className="w-3.5 h-3.5 text-white shrink-0" />
            <span className="truncate">{targetOwnerName}</span>
          </div>
          <button
            type="button"
            disabled={!textValue.trim() || posting}
            onClick={handleSubmitText}
            className="w-11 h-11 rounded-full bg-[#25D366] text-zinc-950 flex items-center justify-center shadow-lg disabled:opacity-45 active:scale-95 transition cursor-pointer shrink-0"
            aria-label="Post text status"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // Step 3b: Photo / Video Preview + Writeup Caption Composer
  return (
    <div className="absolute inset-0 z-50 bg-black text-white flex flex-col">
      {hiddenFileInput}
      <div className="pt-12 px-4 pb-2 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-3 py-1.5 rounded-full bg-white/10 text-[11px] font-semibold cursor-pointer"
        >
          Change file
        </button>
      </div>

      <div className="flex-1 min-h-0 flex items-center justify-center bg-black overflow-hidden">
        {!mediaPreviewUrl ? (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-5 py-3 rounded-2xl bg-[#25D366] text-zinc-950 text-xs font-bold cursor-pointer"
          >
            Pick Photo or Video
          </button>
        ) : mediaType === 'video' ? (
          <video
            src={mediaPreviewUrl}
            controls
            playsInline
            onLoadedMetadata={(e) => {
              const d = e.currentTarget.duration;
              if (isFinite(d) && d > 0) setVideoDuration(d);
            }}
            className="max-w-full max-h-full object-contain"
          />
        ) : (
          <img
            src={mediaPreviewUrl}
            alt="Status preview"
            className="max-w-full max-h-full object-contain"
          />
        )}
      </div>

      {/* Caption Writeup + Send */}
      <div className="px-3 pt-2.5 pb-6 bg-black/90 space-y-2 shrink-0">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a caption..."
            className="flex-1 px-4 py-2.5 rounded-full bg-[#1F2C34] text-xs text-white placeholder:text-zinc-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={!pickedFile || posting}
            onClick={handleSubmitMedia}
            className="w-11 h-11 rounded-full bg-[#25D366] text-zinc-950 flex items-center justify-center shadow-lg disabled:opacity-45 active:scale-95 transition cursor-pointer shrink-0"
            aria-label="Post status"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] text-zinc-400">
            Posting to <strong className="text-white">{targetOwnerName}</strong>
            {mediaType === 'video' && videoDuration > 0
              ? ` · ${formatStatusDuration(videoDuration)}`
              : ''}
          </span>
        </div>
      </div>
    </div>
  );
};

// Full-screen Status Viewer (Screenshots 4, 8, 13)
export const WAStatusViewerModal: React.FC<{
  ownerId: string;
  ownerName: string;
  ownerAvatarMediaId?: string;
  statuses: WAStatusItem[];
  contacts: WAStatusContactRef[];
  initialStatusId?: string;
  nowMs: number;
  onClose: () => void;
  onMarkViewedByMe: (statusId: string) => void;
  onToggleLikeByMe: (statusId: string) => void;
  onReplyAsMe: (status: WAStatusItem, text: string) => void;
  onDeleteStatus: (statusId: string) => void;
  onJumpToChat: (contactId: string) => void;
}> = ({
  ownerId,
  ownerName,
  ownerAvatarMediaId,
  statuses,
  contacts,
  initialStatusId,
  nowMs,
  onClose,
  onMarkViewedByMe,
  onToggleLikeByMe,
  onReplyAsMe,
  onDeleteStatus,
  onJumpToChat,
}) => {
  const isMine = ownerId === 'me';
  const ordered = [...statuses].sort((a, b) => a.createdAt - b.createdAt);
  const startIdx = initialStatusId
    ? Math.max(0, ordered.findIndex((s) => s.id === initialStatusId))
    : 0;
  const [index, setIndex] = useState(startIdx);
  const [progress, setProgress] = useState(0);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [showViewersSheet, setShowViewersSheet] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyFocused, setReplyFocused] = useState(false);
  const [justSentReply, setJustSentReply] = useState(false);

  const current = ordered[index];

  useEffect(() => {
    if (!current) {
      onClose();
      return;
    }
    if (!isMine && !current.viewedByMe) {
      onMarkViewedByMe(current.id);
    }
  }, [current?.id, isMine]);

  useEffect(() => {
    let active = true;
    if (!current || current.type === 'text' || !current.mediaId) {
      setMediaUrl(null);
      return;
    }
    getWAMediaUrl(current.mediaId).then((res) => {
      if (active) setMediaUrl(res);
    });
    return () => {
      active = false;
    };
  }, [current?.id, current?.mediaId, current?.type]);

  // Auto progress timer for text/photo statuses
  useEffect(() => {
    if (!current || showViewersSheet || replyFocused || current.type === 'video') {
      return;
    }
    setProgress(0);
    const totalMs = 5500;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - started) / totalMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        if (index < ordered.length - 1) {
          setIndex((i) => i + 1);
        } else {
          onClose();
        }
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [current?.id, showViewersSheet, replyFocused, index, ordered.length]);

  if (!current) return null;

  const fontClass =
    STATUS_FONT_STYLES.find((f) => f.id === current.fontStyle)?.className || 'font-sans';

  const goPrev = () => {
    if (index > 0) setIndex((i) => i - 1);
  };
  const goNext = () => {
    if (index < ordered.length - 1) setIndex((i) => i + 1);
    else onClose();
  };

  const handleSendReply = () => {
    const clean = replyText.trim();
    if (!clean) return;
    onReplyAsMe(current, clean);
    setReplyText('');
    setReplyFocused(false);
    setJustSentReply(true);
    window.setTimeout(() => setJustSentReply(false), 1800);
  };

  const likedContactIds = new Set(current.likes.map((l) => l.contactId));

  return (
    <div
      className="absolute inset-0 z-50 bg-black text-white flex flex-col overflow-hidden select-none"
      style={
        current.type === 'text' ? { backgroundColor: current.bgColor || STATUS_BG_COLORS[0] } : undefined
      }
    >
      {/* Segmented Top Progress Bars */}
      <div className="pt-11 px-2.5 flex items-center gap-1 z-20 shrink-0">
        {ordered.map((s, idx) => (
          <div key={s.id} className="flex-1 h-[2.5px] rounded-full bg-white/30 overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-75"
              style={{
                width: idx < index ? '100%' : idx === index ? `${progress}%` : '0%',
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="px-2.5 pt-2 pb-2 flex items-center gap-2 z-20 shrink-0 bg-gradient-to-b from-black/50 to-transparent">
        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <WAStatusAvatarCircle
          mediaId={ownerAvatarMediaId}
          name={ownerName}
          sizeClass="w-8.5 h-8.5"
          showPlusBadge={isMine}
        />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold leading-tight truncate">
            {isMine ? 'My status' : ownerName}
          </p>
          <p className="text-[10.5px] text-white/80 leading-tight">
            {formatStatusUploadTime(current.createdAt, nowMs)}
          </p>
        </div>
        {current.type === 'video' && (
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="w-8 h-8 rounded-full bg-black/35 flex items-center justify-center cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}
        {isMine && (
          <button
            type="button"
            onClick={() => {
              onDeleteStatus(current.id);
              if (ordered.length <= 1) onClose();
              else setIndex((i) => Math.max(0, i - 1));
            }}
            className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer text-white/90"
            title="Delete status"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Main Content Area with Tap Left/Right zones */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden">
        {current.type === 'text' ? (
          <div className="px-6 text-center">
            <p className={`text-white text-3xl leading-snug break-words ${fontClass}`}>
              {current.text}
            </p>
          </div>
        ) : current.type === 'video' ? (
          mediaUrl ? (
            <video
              key={current.id}
              src={mediaUrl}
              autoPlay
              muted={isMuted}
              playsInline
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0) setProgress(Math.min(100, (v.currentTime / v.duration) * 100));
              }}
              onEnded={goNext}
              className="max-w-full max-h-full object-contain"
            />
          ) : (
            <Video className="w-10 h-10 text-white/50" />
          )
        ) : mediaUrl ? (
          <img src={mediaUrl} alt="" className="max-w-full max-h-full object-contain" />
        ) : (
          <ImageIcon className="w-10 h-10 text-white/50" />
        )}

        {/* Tap Zones */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous status"
          className="absolute left-0 top-0 bottom-0 w-1/3 z-10 cursor-pointer"
        />
        <button
          type="button"
          onClick={goNext}
          aria-label="Next status"
          className="absolute right-0 top-0 bottom-0 w-2/3 z-10 cursor-pointer"
        />
      </div>

      {/* Caption Writeup Overlay (matching Screenshot 13!) */}
      {current.type !== 'text' && current.caption && (
        <div className="px-4 py-2 bg-black/60 backdrop-blur-xs text-center z-20 shrink-0">
          <p className="text-[13px] font-medium text-white leading-snug">{current.caption}</p>
        </div>
      )}

      {/* Bottom Controls */}
      {isMine ? (
        <div className="px-4 pt-2.5 pb-6 bg-black/80 flex items-center justify-between z-20 shrink-0">
          <button
            type="button"
            onClick={() => setShowViewersSheet(true)}
            className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 flex items-center gap-2 text-xs font-bold cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>
              {current.views.length} {current.views.length === 1 ? 'view' : 'views'}
            </span>
            {current.likes.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[#25D366]">
                <Heart className="w-3.5 h-3.5 fill-[#25D366]" />
                {current.likes.length}
              </span>
            )}
          </button>
          {current.replies.length > 0 && (
            <button
              type="button"
              onClick={() => setShowViewersSheet(true)}
              className="px-3.5 py-2 rounded-full bg-emerald-500/20 text-[#25D366] text-xs font-bold cursor-pointer"
            >
              {current.replies.length} {current.replies.length === 1 ? 'reply' : 'replies'}
            </button>
          )}
        </div>
      ) : (
        <div className="px-3 pt-2 pb-6 bg-black/75 z-20 shrink-0 space-y-1">
          {justSentReply && (
            <p className="text-center text-[10.5px] font-bold text-[#25D366]">
              Reply sent to {ownerName}
            </p>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onFocus={() => setReplyFocused(true)}
              onBlur={() => setReplyFocused(false)}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendReply();
              }}
              placeholder="Reply..."
              className="flex-1 px-4 py-2.5 rounded-full bg-[#1F2C34] text-xs text-white placeholder:text-zinc-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onToggleLikeByMe(current.id)}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Like status"
            >
              <Heart
                className={`w-5 h-5 transition ${
                  current.likedByMe ? 'text-[#25D366] fill-[#25D366] scale-110' : 'text-white'
                }`}
              />
            </button>
            <button
              type="button"
              disabled={!replyText.trim()}
              onClick={handleSendReply}
              className="w-10 h-10 rounded-full bg-[#25D366] text-zinc-950 flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
              aria-label="Send reply"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Viewed by X Bottom Sheet (exact match to Screenshot 8!) */}
      {isMine && showViewersSheet && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/55">
          <button
            type="button"
            onClick={() => setShowViewersSheet(false)}
            className="flex-1 cursor-pointer"
            aria-label="Close viewers list"
          />
          <div className="max-h-[72%] bg-[#121B22] text-white rounded-t-3xl flex flex-col overflow-hidden border-t border-white/10">
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
              <h3 className="text-[14px] font-bold">
                Viewed by {current.views.length}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteStatus(current.id);
                    setShowViewersSheet(false);
                    if (ordered.length <= 1) onClose();
                    else setIndex((i) => Math.max(0, i - 1));
                  }}
                  className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowViewersSheet(false)}
                  className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
              {/* Replies Section */}
              {current.replies.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-[11px] font-semibold text-zinc-400">
                    {current.replies.length}{' '}
                    {current.replies.length === 1 ? 'reply' : 'replies'}
                  </p>
                  {current.replies.map((rep) => {
                    const contact = contacts.find((c) => c.id === rep.contactId);
                    return (
                      <div key={rep.id} className="flex items-center gap-3">
                        <WAStatusAvatarCircle
                          mediaId={contact?.avatarMediaId}
                          name={rep.contactName}
                          sizeClass="w-10 h-10"
                          ringState={contact ? getOwnerStatusRingState(statuses, contact.id, nowMs) : 'none'}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-[12.5px] font-bold truncate">{rep.contactName}</p>
                          <p className="text-[11px] text-zinc-300 truncate">{rep.text}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowViewersSheet(false);
                            onClose();
                            onJumpToChat(rep.contactId);
                          }}
                          className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer shrink-0"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Views Section */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold text-zinc-400">
                  {current.views.length}{' '}
                  {current.views.length === 1 ? 'view' : 'views'}
                </p>
                {current.views.length === 0 ? (
                  <p className="text-[11px] text-zinc-500 py-4 text-center">
                    No views yet. Use the three-dots menu in Updates to add contact views, likes, or replies.
                  </p>
                ) : (
                  [...current.views]
                    .sort((a, b) => b.viewedAt - a.viewedAt)
                    .map((vw) => {
                      const contact = contacts.find((c) => c.id === vw.contactId);
                      const didLike = likedContactIds.has(vw.contactId);
                      return (
                        <div key={vw.contactId} className="flex items-center gap-3">
                          <WAStatusAvatarCircle
                            mediaId={contact?.avatarMediaId}
                            name={contact?.name || 'Contact'}
                            sizeClass="w-10 h-10"
                            ringState={didLike ? 'unviewed' : 'none'}
                            showHeartBadge={didLike}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-[12.5px] font-bold truncate">
                              {contact?.name || 'Contact'}
                            </p>
                            <p className="text-[10.5px] text-zinc-400">
                              {formatStatusUploadTime(vw.viewedAt, nowMs)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setShowViewersSheet(false);
                              onClose();
                              onJumpToChat(vw.contactId);
                            }}
                            className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-300 cursor-pointer shrink-0"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Three-dots menu action modal: Contact view status / Contact like status / Contact reply status
export const WAContactStatusActionModal: React.FC<{
  action: 'view' | 'like' | 'reply';
  contacts: WAStatusContactRef[];
  myStatuses: WAStatusItem[];
  nowMs: number;
  onClose: () => void;
  onConfirm: (params: {
    action: 'view' | 'like' | 'reply';
    contactId: string;
    statusIds: string[];
    replyText?: string;
  }) => void;
}> = ({ action, contacts, myStatuses, nowMs, onClose, onConfirm }) => {
  const nonGroupContacts = contacts.filter((c) => !c.isGroup);
  const orderedMine = [...myStatuses].sort((a, b) => b.createdAt - a.createdAt);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [selectedStatusIds, setSelectedStatusIds] = useState<string[]>([]);
  const [replyText, setReplyText] = useState('');

  const isMulti = action === 'view' || action === 'like';
  const titleMap = {
    view: 'Contact view status',
    like: 'Contact like status',
    reply: 'Contact reply status',
  };

  const selectedContact = nonGroupContacts.find((c) => c.id === selectedContactId);

  const toggleStatus = (id: string) => {
    if (isMulti) {
      setSelectedStatusIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    } else {
      setSelectedStatusIds([id]);
    }
  };

  const handleSubmit = () => {
    if (!selectedContactId || selectedStatusIds.length === 0) return;
    if (action === 'reply' && !replyText.trim()) return;
    onConfirm({
      action,
      contactId: selectedContactId,
      statusIds: selectedStatusIds,
      replyText: action === 'reply' ? replyText.trim() : undefined,
    });
    onClose();
  };

  return (
    <div className="absolute inset-0 z-50 bg-[#0B141A] text-white flex flex-col">
      <div className="pt-12 px-3 pb-3 border-b border-white/10 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            if (selectedContactId) {
              setSelectedContactId(null);
              setSelectedStatusIds([]);
            } else {
              onClose();
            }
          }}
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-bold truncate">{titleMap[action]}</h2>
          <p className="text-[10px] text-zinc-400 truncate">
            {!selectedContactId
              ? 'Step 1: Select a contact'
              : isMulti
              ? `Step 2: Select statuses (${selectedStatusIds.length}/${orderedMine.length})`
              : 'Step 2: Select 1 status & write reply'}
          </p>
        </div>
      </div>

      {!selectedContactId ? (
        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {nonGroupContacts.length === 0 ? (
            <div className="py-16 px-6 text-center text-xs text-zinc-400">
              No contacts available. Add a contact in Chats first.
            </div>
          ) : (
            nonGroupContacts.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedContactId(c.id);
                  setSelectedStatusIds([]);
                }}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-white/5 text-left cursor-pointer"
              >
                <WAStatusAvatarCircle mediaId={c.avatarMediaId} name={c.name} sizeClass="w-10 h-10" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate">{c.name}</p>
                  <p className="text-[10px] text-zinc-400 truncate">{c.phone}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-500" />
              </button>
            ))
          )}
        </div>
      ) : orderedMine.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-zinc-400">
          You don&apos;t have any active statuses yet. Post one under My status first.
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {isMulti && (
              <div className="px-4 py-2 flex items-center justify-between bg-white/5">
                <span className="text-[11px] font-semibold text-zinc-300">
                  {selectedContact?.name}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedStatusIds.length === orderedMine.length) {
                      setSelectedStatusIds([]);
                    } else {
                      setSelectedStatusIds(orderedMine.map((s) => s.id));
                    }
                  }}
                  className="text-[11px] font-bold text-[#25D366] cursor-pointer"
                >
                  {selectedStatusIds.length === orderedMine.length ? 'Clear all' : 'Select all'}
                </button>
              </div>
            )}

            {orderedMine.map((s) => {
              const checked = selectedStatusIds.includes(s.id);
              const alreadyViewed = s.views.some((v) => v.contactId === selectedContactId);
              const alreadyLiked = s.likes.some((l) => l.contactId === selectedContactId);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleStatus(s.id)}
                  className={`w-full px-4 py-3 flex items-center gap-3 text-left cursor-pointer ${
                    checked ? 'bg-[#25D366]/12' : 'hover:bg-white/5'
                  }`}
                >
                  <WAStatusThumbnail status={s} className="w-11 h-11 rounded-full shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold truncate">
                      {s.type === 'text'
                        ? s.text || 'Text status'
                        : s.caption || (s.type === 'video' ? 'Video status' : 'Photo status')}
                    </p>
                    <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                      {formatStatusUploadTime(s.createdAt, nowMs)}
                      {alreadyViewed && action === 'view' ? ' · Already viewed' : ''}
                      {alreadyLiked && action === 'like' ? ' · Already liked' : ''}
                    </p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-[#25D366] border-[#25D366] text-zinc-950'
                        : 'border-zinc-500'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 pb-6 border-t border-white/10 space-y-2.5 shrink-0 bg-[#121B22]">
            {action === 'reply' && (
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply from ${selectedContact?.name || 'contact'}...`}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#202C33] text-xs text-white placeholder:text-zinc-400 focus:outline-none"
              />
            )}
            <button
              type="button"
              disabled={
                selectedStatusIds.length === 0 || (action === 'reply' && !replyText.trim())
              }
              onClick={handleSubmit}
              className="w-full py-3 rounded-2xl bg-[#25D366] text-zinc-950 text-xs font-extrabold disabled:opacity-40 cursor-pointer"
            >
              {action === 'view'
                ? `Mark Viewed (${selectedStatusIds.length})`
                : action === 'like'
                ? `Like Selected (${selectedStatusIds.length})`
                : 'Send Status Reply'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
