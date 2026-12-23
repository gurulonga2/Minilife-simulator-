import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  Phone,
  Video,
  Send,
  Search,
  UserCheck,
  X,
  Check,
  CheckCheck,
  Radio,
  MessageCircle,
  Image as ImageIcon,
  Plus,
  Paperclip,
  FileText,
} from 'lucide-react';
import { useHardwareState } from '../lib/hardware';
import {
  registerSessionFile,
  openFileInFilesApp,
  formatFileSize,
} from '../lib/filesSession';
import {
  FB_STATE_EVENT,
  FacebookAccount,
  FacebookMessengerThread,
  appendMessengerMessage,
  getOrCreateMessengerThread,
  markMessengerThreadRead,
  markMessengerUserMessagesSeen,
  readMessengerThreads,
} from '../lib/facebook';
import { META_SUITE_STATE_EVENT } from '../lib/metaBusinessSuite';
import { saveFacebookChatMedia } from '../lib/facebookDb';
import { FacebookSuggestedFriend } from '../lib/facebookFeedEngine';
import { FbMultiPhotoGrid } from './FbMultiPhotoGrid';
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
  ToolsMessengerAudioBubble,
  ToolsVideoEditBubble,
  ToolsWebsiteLinkPreviewBubble,
} from './ToolsMessageBubbles';

interface StagedPhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

function readFilesAsStagedPhotos(files: FileList | null): Promise<StagedPhotoItem[]> {
  if (!files || files.length === 0) return Promise.resolve([]);
  const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 12);
  return Promise.all(
    list.map(
      (file) =>
        new Promise<StagedPhotoItem>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve({
              id: `stg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              file,
              previewUrl: typeof reader.result === 'string' ? reader.result : '',
            });
          };
          reader.onerror = () => {
            resolve({
              id: `stg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              file,
              previewUrl: '',
            });
          };
          reader.readAsDataURL(file);
        })
    )
  ).then((items) => items.filter((i) => Boolean(i.previewUrl)));
}

export interface MessengerPeerTarget {
  peerId: string;
  peerName: string;
  peerAvatarUrl: string;
  peerAvatarBg: string;
  peerVerified?: boolean;
  peerSubtitle?: string;
}

interface FacebookMessengerOverlayProps {
  account: FacebookAccount;
  isDark: boolean;
  initialPeer?: MessengerPeerTarget | null;
  suggestedContacts: FacebookSuggestedFriend[];
  onClose: () => void;
  onTriggerNotification?: (title: string, body: string) => void;
}

const MessengerAvatar: React.FC<{
  src?: string;
  name: string;
  bg: string;
  sizeClass?: string;
  online?: boolean;
}> = ({ src, name, bg, sizeClass = 'w-11 h-11', online = false }) => {
  const [failed, setFailed] = useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  return (
    <div className="relative shrink-0">
      <div className={`${sizeClass} rounded-full overflow-hidden`}>
        {!src || failed ? (
          <div
            className="w-full h-full flex items-center justify-center text-white font-bold text-xs"
            style={{ background: bg }}
          >
            {initials || 'F'}
          </div>
        ) : (
          <img
            src={src}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#18191A]" />
      )}
    </div>
  );
};

export const FacebookMessengerOverlay: React.FC<FacebookMessengerOverlayProps> = ({
  account,
  isDark,
  initialPeer,
  suggestedContacts,
  onClose,
  onTriggerNotification,
}) => {
  const [threads, setThreads] = useState<FacebookMessengerThread[]>(() =>
    readMessengerThreads(account.id)
  );
  const [activePeerId, setActivePeerId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [userDraft, setUserDraft] = useState('');

  // WhatsApp-style Spoof Mode state:
  // Tap the Voice Call (Phone) icon OR the Spoof Reply button to switch into Contact Spoof Modal
  const [isSpoofModalOpen, setIsSpoofModalOpen] = useState(false);
  const [spoofDraft, setSpoofDraft] = useState('');

  // Multi-image attachment staging (both normal chat & Spoof Mode)
  const [userStagedPhotos, setUserStagedPhotos] = useState<StagedPhotoItem[]>([]);
  const [spoofStagedPhotos, setSpoofStagedPhotos] = useState<StagedPhotoItem[]>([]);
  const [isSendingMedia, setIsSendingMedia] = useState(false);

  const [pendingToolDispatch, setPendingToolDispatchState] = useState<ToolsPendingDispatch | null>(() => {
    const p = readPendingToolDispatch();
    return p && p.platform === 'Messenger' ? p : null;
  });
  const [selectedToolPeerIds, setSelectedToolPeerIds] = useState<string[]>([]);

  useEffect(() => {
    const syncDispatch = () => {
      const p = readPendingToolDispatch();
      if (p && p.platform === 'Messenger') {
        setPendingToolDispatchState(p);
        setSelectedToolPeerIds([]);
      } else {
        setPendingToolDispatchState(null);
      }
    };
    window.addEventListener(TOOLS_STATE_EVENT, syncDispatch);
    return () => window.removeEventListener(TOOLS_STATE_EVENT, syncDispatch);
  }, []);

  const userPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const userFileInputRef = useRef<HTMLInputElement | null>(null);
  const { canShareRealFiles } = useHardwareState();
  const spoofPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const spoofEndRef = useRef<HTMLDivElement | null>(null);

  const reloadThreads = () => {
    setThreads(readMessengerThreads(account.id));
  };

  useEffect(() => {
    const onExternalSync = () => {
      setThreads(readMessengerThreads(account.id));
    };
    window.addEventListener(FB_STATE_EVENT, onExternalSync);
    window.addEventListener(META_SUITE_STATE_EVENT, onExternalSync);
    return () => {
      window.removeEventListener(FB_STATE_EVENT, onExternalSync);
      window.removeEventListener(META_SUITE_STATE_EVENT, onExternalSync);
    };
  }, [account.id]);

  // Open direct thread when launched from a profile / friend card
  useEffect(() => {
    if (initialPeer) {
      const thread = getOrCreateMessengerThread(account.id, initialPeer);
      markMessengerThreadRead(account.id, thread.peerId);
      setThreads(readMessengerThreads(account.id));
      setActivePeerId(thread.peerId);
    }
  }, [initialPeer, account.id]);

  const activeThread = threads.find((t) => t.peerId === activePeerId) || null;

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeThread?.messages.length, activePeerId]);

  useEffect(() => {
    if (isSpoofModalOpen && spoofEndRef.current) {
      spoofEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isSpoofModalOpen, activeThread?.messages.length]);

  const handleOpenPeer = (peer: MessengerPeerTarget) => {
    const thread = getOrCreateMessengerThread(account.id, peer);
    markMessengerThreadRead(account.id, thread.peerId);
    reloadThreads();
    setActivePeerId(thread.peerId);
    setUserStagedPhotos([]);
    setSpoofStagedPhotos([]);
  };

  const handlePickUserPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const items = await readFilesAsStagedPhotos(e.target.files);
    e.target.value = '';
    if (items.length > 0) {
      setUserStagedPhotos((prev) => [...prev, ...items].slice(0, 12));
    }
  };

  const handlePickSpoofPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const items = await readFilesAsStagedPhotos(e.target.files);
    e.target.value = '';
    if (items.length > 0) {
      setSpoofStagedPhotos((prev) => [...prev, ...items].slice(0, 12));
    }
  };

  const handleSendUserMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || isSendingMedia) return;
    const text = userDraft.trim();
    if (!text && userStagedPhotos.length === 0) return;

    setIsSendingMedia(true);
    try {
      const mediaKeys: string[] = [];
      for (let i = 0; i < userStagedPhotos.length; i++) {
        const key = `fbm_${account.id}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
        await saveFacebookChatMedia(key, userStagedPhotos[i].file);
        mediaKeys.push(key);
      }

      appendMessengerMessage(
        account.id,
        {
          peerId: activeThread.peerId,
          peerName: activeThread.peerName,
          peerAvatarUrl: activeThread.peerAvatarUrl,
          peerAvatarBg: activeThread.peerAvatarBg,
          peerVerified: activeThread.peerVerified,
          peerSubtitle: activeThread.peerSubtitle,
        },
        'user',
        text,
        mediaKeys.length > 0 ? { mediaKeys } : undefined
      );
      setUserDraft('');
      setUserStagedPhotos([]);
      reloadThreads();
    } finally {
      setIsSendingMedia(false);
    }
  };

  // WhatsApp-style Spoof Trigger: tapping Phone icon turns user ticks to Seen & opens Spoof Reply Mode
  const handleOpenSpoofMode = () => {
    if (!activeThread) return;
    markMessengerUserMessagesSeen(account.id, activeThread.peerId);
    reloadThreads();
    setIsSpoofModalOpen(true);
  };

  const handleSendSpoofReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || isSendingMedia) return;
    const text = spoofDraft.trim();
    if (!text && spoofStagedPhotos.length === 0) return;

    setIsSendingMedia(true);
    try {
      const mediaKeys: string[] = [];
      for (let i = 0; i < spoofStagedPhotos.length; i++) {
        const key = `fbm_sp_${account.id}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`;
        await saveFacebookChatMedia(key, spoofStagedPhotos[i].file);
        mediaKeys.push(key);
      }

      appendMessengerMessage(
        account.id,
        {
          peerId: activeThread.peerId,
          peerName: activeThread.peerName,
          peerAvatarUrl: activeThread.peerAvatarUrl,
          peerAvatarBg: activeThread.peerAvatarBg,
          peerVerified: activeThread.peerVerified,
          peerSubtitle: activeThread.peerSubtitle,
        },
        'peer',
        text,
        mediaKeys.length > 0 ? { mediaKeys } : undefined
      );
      setSpoofDraft('');
      setSpoofStagedPhotos([]);
      reloadThreads();
      const notifBody =
        text ||
        (mediaKeys.length > 1 ? `Sent ${mediaKeys.length} photos` : 'Sent a photo');
      onTriggerNotification?.('Facebook', `${activeThread.peerName}: ${notifBody}`);
    } finally {
      setIsSendingMedia(false);
    }
  };

  // Quick contacts row: friends + pending requests + followed creators + suggested people
  const quickPeople: MessengerPeerTarget[] = [
    ...account.friends.map((f) => ({
      peerId: f.personId,
      peerName: f.name,
      peerAvatarUrl: f.avatarUrl,
      peerAvatarBg: f.avatarBg,
      peerVerified: f.verified,
      peerSubtitle: `Friend · ${f.location}`,
    })),
    ...account.friendRequests.map((r) => ({
      peerId: r.personId,
      peerName: r.name,
      peerAvatarUrl: r.avatarUrl,
      peerAvatarBg: r.avatarBg,
      peerVerified: r.verified,
      peerSubtitle: r.location,
    })),
    ...account.followedCreators.map((c) => ({
      peerId: c.creatorId,
      peerName: c.name,
      peerAvatarUrl: c.avatarUrl,
      peerAvatarBg: 'linear-gradient(135deg, #1877F2, #0C4A9E)',
      peerVerified: c.verified,
      peerSubtitle: c.category,
    })),
    ...suggestedContacts.slice(0, 10).map((s) => ({
      peerId: s.creatorId,
      peerName: s.name,
      peerAvatarUrl: s.avatarUrl,
      peerAvatarBg: s.avatarBg,
      peerVerified: s.verified,
      peerSubtitle: s.location,
    })),
  ].filter((item, idx, arr) => arr.findIndex((x) => x.peerId === item.peerId) === idx);

  const filteredThreads = threads.filter((t) =>
    !searchQuery.trim()
      ? true
      : t.peerName.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const bgClass = isDark ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-white text-[#050505]';
  const mutedClass = isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]';
  const borderClass = isDark ? 'border-[#3E4042]' : 'border-[#E4E6EB]';
  const inputBgClass = isDark ? 'bg-[#3A3B3C] text-white placeholder-[#B0B3B8]' : 'bg-[#F0F2F5] text-[#050505] placeholder-[#65676B]';

  // ACTIVE CONVERSATION SCREEN
  if (activeThread) {
    return (
      <div
        id="fb_messenger_chat_view"
        className={`absolute inset-0 z-50 flex flex-col pt-11 ${bgClass}`}
      >
        {/* Chat Header */}
        <div className={`px-3 py-2 border-b flex items-center justify-between gap-2 shrink-0 ${borderClass}`}>
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setActivePeerId(null)}
              className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
              aria-label="Back to Messenger chats"
            >
              <ChevronLeft className="w-6 h-6 text-[#0084FF]" />
            </button>
            <MessengerAvatar
              src={activeThread.peerAvatarUrl}
              name={activeThread.peerName}
              bg={activeThread.peerAvatarBg}
              sizeClass="w-9 h-9"
              online
            />
            <div className="min-w-0">
              <p className="text-[14px] font-bold leading-tight truncate">{activeThread.peerName}</p>
              <p className="text-[11px] text-emerald-500 font-medium leading-tight">Active now</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* SECRET SPOOF TRIGGER (Matches WhatsApp Voice Call Spoof Trigger!) */}
            <button
              type="button"
              onClick={handleOpenSpoofMode}
              title="Voice Call / Spoof Reply Mode"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0084FF] hover:bg-[#0084FF]/10 cursor-pointer"
              aria-label="Voice call and spoof reply"
            >
              <Phone className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleOpenSpoofMode}
              title="Spoof Reply"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#0084FF] hover:bg-[#0084FF]/10 cursor-pointer"
              aria-label="Video call"
            >
              <Video className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages Scroll Area */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2.5">
          {/* Peer Profile Header inside empty/top chat */}
          <div className="flex flex-col items-center text-center py-4">
            <MessengerAvatar
              src={activeThread.peerAvatarUrl}
              name={activeThread.peerName}
              bg={activeThread.peerAvatarBg}
              sizeClass="w-16 h-16"
            />
            <p className="text-[16px] font-bold mt-2">{activeThread.peerName}</p>
            <p className={`text-[12px] ${mutedClass}`}>{activeThread.peerSubtitle}</p>
            <p className={`text-[10.5px] mt-1 ${mutedClass}`}>
              Tap the phone icon above anytime to reply as {activeThread.peerName.split(' ')[0]} (Spoof Mode).
            </p>
          </div>

          {activeThread.messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const hasMedia = Array.isArray(msg.mediaKeys) && msg.mediaKeys.length > 0;
            const matchedSite =
              msg.text && !msg.toolAttachment ? matchToolsWebsiteInText(msg.text) : null;

            return (
              <div
                key={msg.id}
                className={`flex items-end gap-1.5 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <MessengerAvatar
                    src={activeThread.peerAvatarUrl}
                    name={activeThread.peerName}
                    bg={activeThread.peerAvatarBg}
                    sizeClass="w-6 h-6"
                  />
                )}
                <div className={`max-w-[78%] flex flex-col gap-1 ${isUser ? 'items-end' : 'items-start'}`}>
                  {msg.toolAttachment?.kind === 'audio' ? (
                    <ToolsMessengerAudioBubble
                      durationSec={msg.toolAttachment.durationSec}
                      statusLabel={msg.seen ? 'Seen' : 'Sent'}
                    />
                  ) : msg.toolAttachment?.kind === 'video_edit' ? (
                    <ToolsVideoEditBubble
                      pictureVaultKey={msg.toolAttachment.pictureVaultKey}
                      durationSec={msg.toolAttachment.durationSec}
                      timeLabel={msg.timeLabel}
                    />
                  ) : msg.fileAttachment ? (
                    <button
                      type="button"
                      onClick={() => openFileInFilesApp(msg.fileAttachment!)}
                      className={`p-2.5 rounded-2xl border flex items-center gap-2 text-left cursor-pointer transition ${
                        isUser
                          ? 'bg-[#0084FF] text-white border-[#0084FF] rounded-br-md hover:bg-[#0073E6]'
                          : isDark
                            ? 'bg-[#303030] text-[#E4E6EB] border-[#3E4042] rounded-bl-md hover:bg-[#3A3B3C]'
                            : 'bg-[#E4E6EB] text-[#050505] border-slate-200 rounded-bl-md hover:bg-slate-200'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isUser ? 'bg-white/20 text-white' : 'bg-sky-500/20 text-sky-500'}`}>
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold truncate">{msg.fileAttachment.name}</p>
                        <p className={`text-[9px] ${isUser ? 'text-white/80' : isDark ? 'text-zinc-400' : 'text-slate-500'}`}>
                          {formatFileSize(msg.fileAttachment.sizeBytes)} · Open in Files
                        </p>
                      </div>
                    </button>
                  ) : (
                    <>
                      {hasMedia && (
                        <FbMultiPhotoGrid mediaKeys={msg.mediaKeys!} source="chat" variant="chat" />
                      )}
                      {matchedSite ? (
                        <div
                          className={`px-2.5 py-2 rounded-2xl ${
                            isUser
                              ? 'bg-[#0084FF] text-white rounded-br-md'
                              : isDark
                                ? 'bg-[#303030] text-[#E4E6EB] rounded-bl-md'
                                : 'bg-[#E4E6EB] text-[#050505] rounded-bl-md'
                          }`}
                        >
                          <ToolsWebsiteLinkPreviewBubble
                            matched={matchedSite}
                            timeLabel={msg.timeLabel}
                            isOwn={isUser}
                            variant="messenger"
                          />
                        </div>
                      ) : (
                        msg.text && (
                          <div
                            className={`px-3.5 py-2 rounded-2xl text-[13.5px] leading-snug break-words ${
                              isUser
                                ? 'bg-[#0084FF] text-white rounded-br-md'
                                : isDark
                                  ? 'bg-[#303030] text-[#E4E6EB] rounded-bl-md'
                                  : 'bg-[#E4E6EB] text-[#050505] rounded-bl-md'
                            }`}
                          >
                            {msg.text}
                          </div>
                        )
                      )}
                      {!matchedSite && (
                        <div className={`flex items-center gap-1 px-1 text-[10px] ${mutedClass}`}>
                          <span>{msg.timeLabel}</span>
                          {isUser &&
                            (msg.seen ? (
                              <CheckCheck className="w-3 h-3 text-[#0084FF]" />
                            ) : (
                              <Check className="w-3 h-3" />
                            ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Staged Multi-Photo Preview Strip */}
        {userStagedPhotos.length > 0 && (
          <div className={`px-3 pt-2 pb-1.5 border-t shrink-0 ${borderClass}`}>
            <div className="flex items-center justify-between mb-1.5">
              <span className={`text-[11px] font-semibold ${mutedClass}`}>
                {userStagedPhotos.length} photo{userStagedPhotos.length > 1 ? 's' : ''} ready to send
              </span>
              <button
                type="button"
                onClick={() => setUserStagedPhotos([])}
                className="text-[11px] font-semibold text-rose-500 cursor-pointer"
              >
                Clear all
              </button>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {userStagedPhotos.map((item) => (
                <div
                  key={item.id}
                  className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-black/15"
                >
                  <img src={item.previewUrl} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() =>
                      setUserStagedPhotos((prev) => prev.filter((p) => p.id !== item.id))
                    }
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
              {userStagedPhotos.length < 12 && (
                <button
                  type="button"
                  onClick={() => userPhotoInputRef.current?.click()}
                  className={`w-14 h-14 rounded-xl border-2 border-dashed flex items-center justify-center shrink-0 cursor-pointer ${
                    isDark
                      ? 'border-[#3E4042] text-[#B0B3B8] hover:bg-white/5'
                      : 'border-slate-300 text-slate-500 hover:bg-slate-50'
                  }`}
                  aria-label="Add more photos"
                >
                  <Plus className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* User Message Input Bar */}
        <form
          onSubmit={handleSendUserMessage}
          className={`px-3 py-2.5 pb-6 border-t flex items-center gap-1.5 shrink-0 ${borderClass}`}
        >
          <input
            ref={userPhotoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handlePickUserPhotos}
          />
          <button
            type="button"
            onClick={handleOpenSpoofMode}
            className="px-2.5 h-9 rounded-full bg-[#0084FF]/15 text-[#0084FF] text-[11px] font-bold shrink-0 cursor-pointer"
          >
            Spoof
          </button>
          {canShareRealFiles && (
            <>
              <input
                ref={userFileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []) as File[];
                  if (files.length === 0 || !activeThread) return;
                  e.target.value = '';
                  for (const f of files) {
                    const { meta } = await registerSessionFile(f, 'messenger');
                    appendMessengerMessage(
                      account.id,
                      {
                        peerId: activeThread.peerId,
                        peerName: activeThread.peerName,
                        peerAvatarUrl: activeThread.peerAvatarUrl,
                        peerAvatarBg: activeThread.peerAvatarBg,
                        peerVerified: activeThread.peerVerified,
                        peerSubtitle: activeThread.peerSubtitle,
                      },
                      'user',
                      meta.name,
                      { fileAttachment: meta }
                    );
                  }
                  reloadThreads();
                }}
              />
              <button
                type="button"
                onClick={() => userFileInputRef.current?.click()}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#0084FF] hover:bg-[#0084FF]/10 shrink-0 cursor-pointer"
                aria-label="Attach files"
                title="Send file from device"
              >
                <Paperclip className="w-5 h-5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => userPhotoInputRef.current?.click()}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#0084FF] hover:bg-[#0084FF]/10 shrink-0 cursor-pointer"
            aria-label="Attach photos"
            title="Send one or more photos"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={userDraft}
            onChange={(e) => setUserDraft(e.target.value)}
            placeholder={userStagedPhotos.length > 0 ? 'Add a caption (optional)...' : 'Message...'}
            className={`flex-1 min-w-0 h-9 px-3.5 rounded-full text-[13.5px] focus:outline-none ${inputBgClass}`}
          />
          <button
            type="submit"
            disabled={isSendingMedia || (!userDraft.trim() && userStagedPhotos.length === 0)}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
              !isSendingMedia && (userDraft.trim() || userStagedPhotos.length > 0)
                ? 'bg-[#0084FF] text-white'
                : 'text-[#0084FF]/40 cursor-not-allowed'
            }`}
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {/* FULL-SCREEN WHATSAPP-STYLE SPOOF REPLY MODAL */}
        {isSpoofModalOpen && (
          <div
            id="fb_messenger_spoof_modal"
            className="absolute inset-0 z-50 bg-[#0B1020] text-white flex flex-col pt-11"
          >
            <div className="px-3.5 py-2.5 border-b border-indigo-500/30 bg-indigo-950/60 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                <div className="min-w-0">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                    <Radio className="w-3.5 h-3.5" /> Spoof Mode Active
                  </p>
                  <p className="text-[11px] text-slate-300 truncate">
                    Replying as <span className="font-bold text-white">{activeThread.peerName}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSpoofModalOpen(false)}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Done
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-2">
              {activeThread.messages.length === 0 ? (
                <p className="text-center text-xs text-slate-400 py-8">
                  Type or attach photos below to send a message arriving from {activeThread.peerName}.
                </p>
              ) : (
                activeThread.messages.map((msg) => {
                  const isPeer = msg.sender === 'peer';
                  const hasMedia = Array.isArray(msg.mediaKeys) && msg.mediaKeys.length > 0;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-1 ${isPeer ? 'items-end' : 'items-start'}`}
                    >
                      <span className="text-[9.5px] text-slate-400 px-1">
                        {isPeer ? `${activeThread.peerName} (Spoofed)` : `${account.firstName} (You)`}
                      </span>
                      {hasMedia && (
                        <FbMultiPhotoGrid mediaKeys={msg.mediaKeys!} source="chat" variant="chat" />
                      )}
                      {msg.text && (
                        <div
                          className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-[13px] ${
                            isPeer
                              ? 'bg-indigo-600 text-white rounded-br-sm'
                              : 'bg-slate-800 text-slate-100 rounded-bl-sm'
                          }`}
                        >
                          {msg.text}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={spoofEndRef} />
            </div>

            {spoofStagedPhotos.length > 0 && (
              <div className="px-3 pt-2 pb-1.5 border-t border-slate-800 bg-slate-950 shrink-0">
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {spoofStagedPhotos.map((item) => (
                    <div
                      key={item.id}
                      className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-indigo-400/40"
                    >
                      <img src={item.previewUrl} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setSpoofStagedPhotos((prev) => prev.filter((p) => p.id !== item.id))
                        }
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                  {spoofStagedPhotos.length < 12 && (
                    <button
                      type="button"
                      onClick={() => spoofPhotoInputRef.current?.click()}
                      className="w-12 h-12 rounded-lg border border-dashed border-indigo-400/50 text-indigo-300 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <form
              onSubmit={handleSendSpoofReply}
              className="px-3 py-3 pb-6 border-t border-slate-800 bg-slate-950 flex items-center gap-2 shrink-0"
            >
              <input
                ref={spoofPhotoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePickSpoofPhotos}
              />
              <button
                type="button"
                onClick={() => spoofPhotoInputRef.current?.click()}
                className="w-9 h-9 rounded-full bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Attach spoof photos"
              >
                <ImageIcon className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={spoofDraft}
                onChange={(e) => setSpoofDraft(e.target.value)}
                placeholder={`Reply as ${activeThread.peerName}...`}
                autoFocus
                className="flex-1 min-w-0 h-10 px-3.5 rounded-full bg-slate-900 border border-indigo-500/40 text-white text-[13.5px] placeholder-slate-400 focus:outline-none focus:border-indigo-400"
              />
              <button
                type="submit"
                disabled={isSendingMedia || (!spoofDraft.trim() && spoofStagedPhotos.length === 0)}
                className="px-4 h-10 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  // MESSENGER INBOX LIST SCREEN
  return (
    <div
      id="fb_messenger_inbox"
      className={`absolute inset-0 z-50 flex flex-col pt-11 ${bgClass}`}
    >
      {/* Top Bar */}
      <div className={`px-3.5 py-2.5 border-b flex items-center justify-between shrink-0 ${borderClass}`}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Close Messenger"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h2 className="text-[20px] font-extrabold tracking-tight">Chats</h2>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#0084FF]/15 text-[#0084FF]">
          Spoof Ready
        </span>
      </div>

      {/* Search */}
      <div className="px-3.5 py-2 shrink-0">
        <div className={`h-9 rounded-full px-3 flex items-center gap-2 ${inputBgClass}`}>
          <Search className={`w-4 h-4 shrink-0 ${mutedClass}`} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Messenger"
            className="flex-1 bg-transparent text-[13px] focus:outline-none"
          />
        </div>
      </div>

      {/* Active Contacts Horizontal Strip */}
      <div className="px-3.5 py-2 flex items-center gap-3 overflow-x-auto scrollbar-none shrink-0">
        {quickPeople.slice(0, 14).map((person) => (
          <button
            key={person.peerId}
            type="button"
            onClick={() => handleOpenPeer(person)}
            className="flex flex-col items-center w-14 shrink-0 cursor-pointer"
          >
            <MessengerAvatar
              src={person.peerAvatarUrl}
              name={person.peerName}
              bg={person.peerAvatarBg}
              sizeClass="w-12 h-12"
              online
            />
            <span className="text-[10.5px] font-medium mt-1 truncate w-full text-center">
              {person.peerName.split(' ')[0]}
            </span>
          </button>
        ))}
      </div>

      {/* Threads List */}
      <div className="flex-1 overflow-y-auto px-2 pb-6">
        {filteredThreads.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <div className="w-12 h-12 rounded-full bg-[#0084FF]/15 text-[#0084FF] mx-auto flex items-center justify-center mb-3">
              <MessageCircle className="w-6 h-6" />
            </div>
            <p className="text-[14px] font-bold">No conversations yet</p>
            <p className={`text-[12px] mt-1 ${mutedClass}`}>
              Tap anyone above or tap Message on any friend or creator profile to start chatting and use Spoof replies.
            </p>
          </div>
        ) : (
          filteredThreads.map((thread) => {
            const last = thread.messages[thread.messages.length - 1];
            return (
              <button
                key={thread.peerId}
                type="button"
                onClick={() => {
                  markMessengerThreadRead(account.id, thread.peerId);
                  reloadThreads();
                  setActivePeerId(thread.peerId);
                }}
                className={`w-full px-2.5 py-2.5 rounded-xl flex items-center gap-3 text-left transition cursor-pointer ${
                  isDark ? 'hover:bg-[#242526]' : 'hover:bg-[#F2F3F5]'
                }`}
              >
                <MessengerAvatar
                  src={thread.peerAvatarUrl}
                  name={thread.peerName}
                  bg={thread.peerAvatarBg}
                  sizeClass="w-12 h-12"
                  online
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[14px] font-bold truncate flex items-center gap-1">
                      {thread.peerName}
                      {thread.peerVerified && (
                        <UserCheck className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                      )}
                    </p>
                    <span className={`text-[11px] shrink-0 ${mutedClass}`}>
                      {last?.timeLabel || ''}
                    </span>
                  </div>
                  <p className={`text-[12.5px] truncate mt-0.5 ${thread.unreadCount > 0 ? 'font-bold' : mutedClass}`}>
                    {last
                      ? `${last.sender === 'user' ? 'You: ' : ''}${
                          last.toolAttachment?.kind === 'audio'
                            ? '🎤 Voice message'
                            : last.toolAttachment?.kind === 'video_edit'
                              ? '🎬 Video'
                              : last.text
                                ? last.mediaKeys && last.mediaKeys.length > 0
                                  ? `📷 ${last.text}`
                                  : last.text
                                : last.mediaKeys && last.mediaKeys.length > 1
                                  ? `Sent ${last.mediaKeys.length} photos`
                                  : 'Sent a photo'
                        }`
                      : 'Tap to start messaging'}
                  </p>
                </div>
                {thread.unreadCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#0084FF] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {thread.unreadCount}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Pending tools.com Messenger Audio Contact Picker */}
      {pendingToolDispatch && pendingToolDispatch.kind === 'audio' && (
        <div className="absolute inset-0 z-[60] bg-black/75 flex flex-col pt-12">
          <div className={`flex-1 flex flex-col rounded-t-3xl overflow-hidden ${bgClass}`}>
            <div className={`px-4 py-3 border-b flex items-center justify-between ${borderClass}`}>
              <div>
                <p className="text-sm font-bold">Send Messenger Audio</p>
                <p className={`text-[11px] ${mutedClass}`}>Select one or multiple contacts</p>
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

            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
              {(() => {
                const candidateMap = new Map<string, MessengerPeerTarget>();
                threads.forEach((t) =>
                  candidateMap.set(t.peerId, {
                    peerId: t.peerId,
                    peerName: t.peerName,
                    peerAvatarUrl: t.peerAvatarUrl,
                    peerAvatarBg: t.peerAvatarBg,
                    peerVerified: t.peerVerified,
                    peerSubtitle: t.peerSubtitle,
                  })
                );
                quickPeople.forEach((p) => {
                  if (!candidateMap.has(p.peerId)) candidateMap.set(p.peerId, p);
                });
                const candidates = Array.from(candidateMap.values());
                return candidates.map((person) => {
                  const selected = selectedToolPeerIds.includes(person.peerId);
                  return (
                    <button
                      key={person.peerId}
                      type="button"
                      onClick={() =>
                        setSelectedToolPeerIds((prev) =>
                          prev.includes(person.peerId)
                            ? prev.filter((id) => id !== person.peerId)
                            : [...prev, person.peerId]
                        )
                      }
                      className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer ${
                        selected ? 'bg-[#0084FF]/15' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MessengerAvatar
                          src={person.peerAvatarUrl}
                          name={person.peerName}
                          bg={person.peerAvatarBg}
                          sizeClass="w-10 h-10"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{person.peerName}</p>
                          <p className={`text-[10.5px] truncate ${mutedClass}`}>{person.peerSubtitle}</p>
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                          selected ? 'bg-[#0084FF] border-[#0084FF] text-white' : 'border-zinc-400'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                });
              })()}
            </div>

            <div className={`p-4 pb-7 border-t ${borderClass}`}>
              <button
                type="button"
                disabled={selectedToolPeerIds.length === 0}
                onClick={() => {
                  const candidateMap = new Map<string, MessengerPeerTarget>();
                  threads.forEach((t) =>
                    candidateMap.set(t.peerId, {
                      peerId: t.peerId,
                      peerName: t.peerName,
                      peerAvatarUrl: t.peerAvatarUrl,
                      peerAvatarBg: t.peerAvatarBg,
                      peerVerified: t.peerVerified,
                      peerSubtitle: t.peerSubtitle,
                    })
                  );
                  quickPeople.forEach((p) => {
                    if (!candidateMap.has(p.peerId)) candidateMap.set(p.peerId, p);
                  });

                  const toolAttachment: ToolsChatAttachment = {
                    kind: 'audio',
                    platform: 'Messenger',
                    durationSec: pendingToolDispatch.durationSec,
                    customVoice: pendingToolDispatch.customVoice,
                    whatToSay: pendingToolDispatch.whatToSay,
                  };

                  selectedToolPeerIds.forEach((pid) => {
                    const target = candidateMap.get(pid);
                    if (!target) return;
                    appendMessengerMessage(account.id, target, 'user', '', { toolAttachment });
                  });

                  consumeToolUsageAfterDispatch(pendingToolDispatch);
                  const firstPeerId = selectedToolPeerIds[0];
                  setPendingToolDispatchState(null);
                  setSelectedToolPeerIds([]);
                  reloadThreads();
                  if (firstPeerId) setActivePeerId(firstPeerId);
                  onTriggerNotification?.(
                    'Messenger',
                    `Audio sent to ${selectedToolPeerIds.length} contact(s). Script sent to Mail.`
                  );
                }}
                className="w-full py-3 rounded-2xl bg-[#0084FF] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send ({selectedToolPeerIds.length})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
