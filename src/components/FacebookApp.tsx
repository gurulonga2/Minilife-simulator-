import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Search,
  PlusSquare,
  Globe,
  MoreHorizontal,
  X,
  ThumbsUp,
  MessageCircle,
  Share2,
  Home,
  Users,
  Bell,
  Menu,
  Camera,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RefreshCw,
  Send,
  Check,
  Mail,
  Moon,
  Sun,
  LogOut,
  UserPlus,
  UserCheck,
  MapPin,
  Music,
  Flag,
  HelpCircle,
  Settings,
  Bookmark,
  Clock,
  Store,
  ShieldAlert,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  FB_STATE_EVENT,
  FacebookAccount,
  FacebookGender,
  FacebookPage,
  FacebookPostMusicTrack,
  FacebookThemeMode,
  FacebookUserPost,
  MAX_PAGES_PER_ACCOUNT,
  PendingFacebookSignup,
  authenticateFacebookAccount,
  cancelFacebookFriendRequest,
  createFacebookAccount,
  deleteFacebookAccountPermanently,
  evaluateFacebookLifecycle,
  formatFacebookCount,
  generateFiveDigitVerificationCode,
  getActiveFacebookAccount,
  getFacebookCurrentRegion,
  getPostMediaKeys,
  getSimulatorGmailAddress,
  readFacebookAccounts,
  readFacebookTheme,
  readFacebookUserPosts,
  readMessengerThreads,
  readPendingFacebookSignup,
  saveFacebookUserPost,
  sendFacebookFriendRequest,
  sendFacebookVerificationGmail,
  setActiveFacebookAccountId,
  toggleFollowFacebookCreator,
  updateFacebookAccount,
  updateFacebookUserPost,
  writeFacebookTheme,
  writePendingFacebookSignup,
} from '../lib/facebook';
import {
  getFacebookPageAvatar,
  getFacebookProfilePicture,
  saveFacebookPostMedia,
  saveFacebookProfilePicture,
} from '../lib/facebookDb';
import {
  EFB_STATE_EVENT,
  RESEND_LONG_COOLDOWN_MS,
  RESEND_SHORT_COOLDOWN_MS,
  deliverFacebookOtpToEverythingFb,
  findEverythingFbOtpItemByContact,
  formatCooldownTimer,
  getResendCooldownRemainingMs,
  readEverythingFbOtpRecords,
  triggerEverythingFbResendOtp,
} from '../lib/everythingFb';
import {
  FacebookCreatorProfileData,
  FacebookFeedPost,
  FacebookFeedSession,
  FacebookStoryItem,
  FacebookSuggestedFriend,
  GeneratedFacebookComment,
} from '../lib/facebookFeedEngine';
import { getSimulatedTime } from '../lib/time';
import { getActiveVpnTierSpec, VPN_SUBSCRIPTION_EVENT } from '../lib/vpnSubscription';
import { INITIAL_SONGS } from '../data';
import { FacebookMessengerOverlay, MessengerPeerTarget } from './FacebookMessengerOverlay';
import { TOOLS_STATE_EVENT, readPendingToolDispatch } from '../lib/toolsCom';
import { FacebookPageWizard } from './FacebookPageWizard';
import { FbMultiPhotoGrid } from './FbMultiPhotoGrid';
import {
  FacebookCreatorProfileView,
  FacebookOwnProfileView,
  FacebookPageDetailView,
} from './FacebookProfilesView';
import {
  CloudAdThread,
  CloudBusinessAd,
  makeCloudThreadId,
  sendCloudAdMessage,
  subscribeActiveCloudBusinessAds,
  subscribeSingleCloudThread,
} from '../lib/metaCloudAds';

interface FacebookAppProps {
  systemTime?: Date;
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
  setActiveApp?: (app: string | null) => void;
}

type BottomTab = 'home' | 'video' | 'friends' | 'notifications' | 'menu';
type AuthScreen = 'landing' | 'signup';
type FriendsSubTab = 'suggestions' | 'requests' | 'friends' | 'following';

const CURATED_FB_MUSIC_TRACKS: FacebookPostMusicTrack[] = [
  { id: 'fb_mus_1', title: 'Essence (feat. Tems)', artist: 'Wizkid', album: 'Made In Lagos', coverGradient: 'from-amber-500 to-rose-700', duration: 249 },
  { id: 'fb_mus_2', title: 'Last Last', artist: 'Burna Boy', album: 'Love, Damini', coverGradient: 'from-emerald-500 to-teal-900', duration: 172 },
  { id: 'fb_mus_3', title: 'Unavailable', artist: 'Davido feat. Musa Keys', album: 'Timeless', coverGradient: 'from-sky-500 to-indigo-800', duration: 170 },
  { id: 'fb_mus_4', title: 'Lonely At The Top', artist: 'Asake', album: 'Work Of Art', coverGradient: 'from-orange-500 to-red-800', duration: 158 },
  { id: 'fb_mus_5', title: 'Calm Down', artist: 'Rema', album: 'Rave & Roses', coverGradient: 'from-fuchsia-600 to-purple-900', duration: 219 },
  { id: 'fb_mus_6', title: 'Chance (Na Ham)', artist: 'Seyi Vibez', album: 'Billion Dollar Baby', coverGradient: 'from-lime-500 to-emerald-800', duration: 185 },
];

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const CURRENT_YEAR = 2026;
const YEARS = Array.from({ length: 85 }, (_, i) => CURRENT_YEAR - 13 - i); // ages 13..97

const COMPOSER_GRADIENTS = [
  { id: 'none', label: 'Plain', value: '' },
  { id: 'fb-blue', label: 'Blue', value: 'linear-gradient(135deg, #1877F2 0%, #0A3D91 100%)' },
  { id: 'crimson', label: 'Crimson', value: 'linear-gradient(135deg, #E11D48 0%, #881337 100%)' },
  { id: 'emerald', label: 'Emerald', value: 'linear-gradient(135deg, #059669 0%, #064E3B 100%)' },
  { id: 'amber', label: 'Sunset', value: 'linear-gradient(135deg, #D97706 0%, #9A3412 100%)' },
  { id: 'midnight', label: 'Dark', value: 'linear-gradient(135deg, #1E293B 0%, #020617 100%)' },
];

const BATCH_SIZE = 20;

// Official Facebook circular blue verified badge SVG
const FacebookVerifiedBadge: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    viewBox="0 0 20 20"
    className={`${className} shrink-0 inline-block`}
    aria-label="Verified account"
  >
    <circle cx="10" cy="10" r="9.5" fill="#1877F2" />
    <path
      d="M8.5 13.6L5.3 10.4L6.6 9.1L8.5 11L13.4 6.1L14.7 7.4L8.5 13.6Z"
      fill="#FFFFFF"
    />
  </svg>
);

// Classic Facebook circular silhouette avatar when user has not uploaded a photo
const DefaultSilhouetteAvatar: React.FC<{ sizeClass?: string; isDark?: boolean }> = ({
  sizeClass = 'w-10 h-10',
  isDark = false,
}) => (
  <div
    className={`${sizeClass} rounded-full overflow-hidden flex items-end justify-center shrink-0 ${
      isDark ? 'bg-zinc-700' : 'bg-[#D8DADF]'
    }`}
  >
    <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
      <circle cx="20" cy="15.5" r="7" fill={isDark ? '#A1A1AA' : '#8A8D91'} />
      <path
        d="M6.5 39C7.8 30.8 13.2 26 20 26C26.8 26 32.2 30.8 33.5 39H6.5Z"
        fill={isDark ? '#A1A1AA' : '#8A8D91'}
      />
    </svg>
  </div>
);

// Resilient creator avatar with instant styled initials fallback (Zero-Broken-Image Policy)
const CreatorAvatar: React.FC<{
  src?: string | null;
  name: string;
  bgGradient: string;
  sizeClass?: string;
  hasStoryRing?: boolean;
}> = React.memo(({ src, name, bgGradient, sizeClass = 'w-10 h-10', hasStoryRing = false }) => {
  const [failed, setFailed] = useState(false);

  const initials = useMemo(() => {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'F';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }, [name]);

  const inner =
    !src || failed ? (
      <div
        className="w-full h-full rounded-full flex items-center justify-center text-white font-bold text-xs tracking-tight select-none"
        style={{ background: bgGradient }}
      >
        {initials}
      </div>
    ) : (
      <img
        src={src}
        alt={name}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full rounded-full object-cover"
      />
    );

  return (
    <div
      className={`${sizeClass} rounded-full shrink-0 overflow-hidden ${
        hasStoryRing ? 'p-[2px] ring-2 ring-[#1877F2]' : ''
      }`}
    >
      {inner}
    </div>
  );
});

// Reaction icon cluster (Blue Like + Red Heart + Haha/Wow)
const ReactionBadges: React.FC<{ types: Array<'like' | 'love' | 'haha' | 'wow'> }> = ({ types }) => (
  <div className="flex items-center -space-x-1">
    {types.slice(0, 3).map((t) => {
      if (t === 'like') {
        return (
          <span
            key={t}
            className="w-[18px] h-[18px] rounded-full bg-[#1877F2] ring-1 ring-white dark:ring-[#242526] flex items-center justify-center"
          >
            <ThumbsUp className="w-2.5 h-2.5 text-white fill-white" />
          </span>
        );
      }
      if (t === 'love') {
        return (
          <span
            key={t}
            className="w-[18px] h-[18px] rounded-full bg-[#F33E58] ring-1 ring-white dark:ring-[#242526] flex items-center justify-center text-[9px] text-white leading-none"
          >
            ♥
          </span>
        );
      }
      if (t === 'haha') {
        return (
          <span
            key={t}
            className="w-[18px] h-[18px] rounded-full bg-[#F7B125] ring-1 ring-white dark:ring-[#242526] flex items-center justify-center text-[9px] leading-none"
          >
            😆
          </span>
        );
      }
      return (
        <span
          key={t}
          className="w-[18px] h-[18px] rounded-full bg-[#F7B125] ring-1 ring-white dark:ring-[#242526] flex items-center justify-center text-[9px] leading-none"
        >
          😮
        </span>
      );
    })}
  </div>
);

// Helper to read one or multiple selected image files into stable Data URL previews
function readSelectedComposerFiles(
  files: FileList | null
): Promise<Array<{ id: string; file: File; previewUrl: string }>> {
  if (!files || files.length === 0) return Promise.resolve([]);
  const list = Array.from(files).filter((f) => f.type.startsWith('image/')).slice(0, 12);
  return Promise.all(
    list.map(
      (file) =>
        new Promise<{ id: string; file: File; previewUrl: string }>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            resolve({
              id: `fbp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              file,
              previewUrl: typeof reader.result === 'string' ? reader.result : '',
            });
          };
          reader.onerror = () => {
            resolve({
              id: `fbp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              file,
              previewUrl: '',
            });
          };
          reader.readAsDataURL(file);
        })
    )
  ).then((items) => items.filter((i) => Boolean(i.previewUrl)));
}

// Messenger lightning bubble SVG matching Facebook top bar
const MessengerIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M12 2C6.48 2 2 6.14 2 11.25c0 2.9 1.45 5.49 3.72 7.18V22l3.4-1.87c.9.25 1.87.38 2.88.38 5.52 0 10-4.14 10-9.26C22 6.14 17.52 2 12 2zm1.03 12.46l-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.91-2.72-5.47 5.8z" />
  </svg>
);

// Facebook Reels / Video play outline icon
const ReelsNavIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    className="w-[22px] h-[22px]"
    fill={active ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth={active ? '1.8' : '2'}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="4" width="18" height="16" rx="4" />
    <path d="M3 9h18" />
    <path d="M9 4l2 5M15 4l2 5" />
    <polygon
      points="10,12 10,17 15,14.5"
      fill={active ? '#FFFFFF' : 'currentColor'}
      stroke="none"
    />
  </svg>
);

export const FacebookApp: React.FC<FacebookAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  // Theme state (Light mode default matching screenshots, synced with iOS status bar)
  const [theme, setTheme] = useState<FacebookThemeMode>(() => readFacebookTheme());
  const isDark = theme === 'dark';

  useEffect(() => {
    writeFacebookTheme(theme);
  }, [theme]);

  // Accounts & active session
  const [accounts, setAccounts] = useState<FacebookAccount[]>(() => readFacebookAccounts());
  const [activeAccount, setActiveAccount] = useState<FacebookAccount | null>(() =>
    getActiveFacebookAccount()
  );
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | null>(null);

  // Restore any in-progress signup draft (critical when user switches to Gmail for 5-digit code and returns)
  const initialPending = useMemo(() => readPendingFacebookSignup(), []);
  const [authScreen, setAuthScreen] = useState<AuthScreen>(() =>
    initialPending ? 'signup' : 'landing'
  );
  const [signupStep, setSignupStep] = useState<1 | 2 | 'gender' | 3 | 4 | 'verify' | 5>(
    () => initialPending?.step || 1
  );

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sign-Up Wizard state
  const [suFirstName, setSuFirstName] = useState(initialPending?.firstName || '');
  const [suLastName, setSuLastName] = useState(initialPending?.lastName || '');
  const [suDay, setSuDay] = useState<number>(initialPending?.day || 14);
  const [suMonth, setSuMonth] = useState<number>(initialPending?.month || 5);
  const [suYear, setSuYear] = useState<number>(initialPending?.year || 2000);
  const [suGender, setSuGender] = useState<FacebookGender>(initialPending?.gender || 'Male');
  const [suContactMethod, setSuContactMethod] = useState<'email' | 'mobile'>(
    initialPending?.contactMethod || 'email'
  );
  const [suEmail, setSuEmail] = useState(
    initialPending?.email || getSimulatorGmailAddress()
  );
  const [suMobile, setSuMobile] = useState(initialPending?.mobile || '');
  const [suPassword, setSuPassword] = useState(initialPending?.password || '');
  const [showSuPassword, setShowSuPassword] = useState(false);
  const [expectedCode, setExpectedCode] = useState(initialPending?.verificationCode || '');
  const [enteredCode, setEnteredCode] = useState('');
  const [otpTarget, setOtpTarget] = useState<'gmail' | 'everythingfb'>(
    initialPending?.otpTarget || 'gmail'
  );
  const [efbItemId, setEfbItemId] = useState<string | null>(
    initialPending?.everythingFbItemId || null
  );
  const [efbCountry, setEfbCountry] = useState<string | null>(
    initialPending?.everythingFbCountry || null
  );
  const [efbDurability, setEfbDurability] = useState<number | null>(
    initialPending?.everythingFbDurability || null
  );
  const [resendAttempts, setResendAttempts] = useState<number>(
    initialPending?.resendAttempts || 0
  );
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(
    initialPending?.resendAvailableAt ?? null
  );
  const [resendNowTick, setResendNowTick] = useState<number>(() => getSimulatedTime());
  const [signupError, setSignupError] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [pendingAvatarPreview, setPendingAvatarPreview] = useState<string | null>(null);
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [createdAccountIdForStep5, setCreatedAccountIdForStep5] = useState<string | null>(
    initialPending?.createdAccountId || null
  );

  // Main App UI State
  const [activeTab, setActiveTab] = useState<BottomTab>('home');
  const [friendsSubTab, setFriendsSubTab] = useState<FriendsSubTab>('suggestions');
  const [regionInfo, setRegionInfo] = useState(() => getFacebookCurrentRegion());
  const [activeVpnTier, setActiveVpnTier] = useState(() => getActiveVpnTierSpec());
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Phase 2 & 3 Overlays: Messenger (with Spoof), Page Wizard, Profiles, Active Page Switching
  const [messengerOpen, setMessengerOpen] = useState(false);
  const [messengerTargetPeer, setMessengerTargetPeer] = useState<MessengerPeerTarget | null>(null);
  const [pageWizardOpen, setPageWizardOpen] = useState(false);
  const [ownProfileOpen, setOwnProfileOpen] = useState(false);
  const [viewingCreatorProfile, setViewingCreatorProfile] = useState<FacebookCreatorProfileData | null>(null);
  const [viewingPageId, setViewingPageId] = useState<string | null>(null);
  const [profileSwitcherOpen, setProfileSwitcherOpen] = useState(false);
  const [isSwitchingProfile, setIsSwitchingProfile] = useState(false);
  const [activePageAvatarUrl, setActivePageAvatarUrl] = useState<string | null>(null);

  // Expandable Menu sections
  const [helpExpanded, setHelpExpanded] = useState(false);
  const [settingsExpanded, setSettingsExpanded] = useState(false);

  // Post Composer State (Text, Photo, Background, AND Music!)
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [composerBg, setComposerBg] = useState('');
  const [composerPhotos, setComposerPhotos] = useState<
    Array<{ id: string; file: File; previewUrl: string }>
  >([]);
  const [composerMusicTrack, setComposerMusicTrack] = useState<FacebookPostMusicTrack | null>(null);
  const [musicPickerOpen, setMusicPickerOpen] = useState(false);
  const [playingPostMusicId, setPlayingPostMusicId] = useState<string | null>(null);
  const [isPublishingPost, setIsPublishingPost] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [deleteAccountModalOpen, setDeleteAccountModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // User-created posts + procedural 1,200-post feed + 2,400-person Friends directory
  const [userPosts, setUserPosts] = useState<FacebookUserPost[]>([]);
  const [cloudAds, setCloudAds] = useState<CloudBusinessAd[]>([]);
  const [visibleCloudAdCount, setVisibleCloudAdCount] = useState(1);
  const [activeCloudAdChat, setActiveCloudAdChat] = useState<CloudBusinessAd | null>(null);
  const [activeCloudThread, setActiveCloudThread] = useState<CloudAdThread | null>(null);
  const [cloudChatInput, setCloudChatInput] = useState('');
  const [feedSession, setFeedSession] = useState<FacebookFeedSession | null>(null);
  const [feedPosts, setFeedPosts] = useState<FacebookFeedPost[]>([]);
  const [stories, setStories] = useState<FacebookStoryItem[]>([]);
  const [suggestedFriends, setSuggestedFriends] = useState<FacebookSuggestedFriend[]>([]);
  const [suggestedFriendsLoaded, setSuggestedFriendsLoaded] = useState(0);
  const [removedFriendIds, setRemovedFriendIds] = useState<Record<string, boolean>>({});
  const [loadedCount, setLoadedCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);

  // Per-post interactive overrides
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [sharedPostIncrements, setSharedPostIncrements] = useState<Record<string, number>>({});
  const [expandedCaptions, setExpandedCaptions] = useState<Record<string, boolean>>({});
  const [hiddenPostIds, setHiddenPostIds] = useState<Record<string, boolean>>({});
  const [mutedReels, setMutedReels] = useState<Record<string, boolean>>({});
  const [customCommentsByPost, setCustomCommentsByPost] = useState<
    Record<string, GeneratedFacebookComment[]>
  >({});
  const [activeCommentPost, setActiveCommentPost] = useState<FacebookFeedPost | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [activeStoryPreview, setActiveStoryPreview] = useState<FacebookStoryItem | null>(null);

  // Activity notifications inside Notifications tab
  const [inAppNotifications, setInAppNotifications] = useState<
    Array<{ id: string; text: string; time: string; unread: boolean }>
  >([]);

  const feedScrollRef = useRef<HTMLDivElement | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const menuAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const composerPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const pullStartYRef = useRef<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Build available music tracks (phone Music library + curated Afrobeats/global tracks)
  const availableMusicTracks = useMemo<FacebookPostMusicTrack[]>(() => {
    let phoneSongs: FacebookPostMusicTrack[] = [];
    try {
      const saved = localStorage.getItem('ios_songs');
      const parsed = saved ? JSON.parse(saved) : INITIAL_SONGS;
      if (Array.isArray(parsed)) {
        phoneSongs = parsed.map((s) => ({
          id: String(s.id),
          title: String(s.title),
          artist: String(s.artist),
          album: s.album ? String(s.album) : undefined,
          coverGradient: String(s.coverGradient || 'from-blue-500 to-indigo-700'),
          duration: Number(s.duration || 180),
        }));
      }
    } catch {
      phoneSongs = INITIAL_SONGS.map((s) => ({
        id: s.id,
        title: s.title,
        artist: s.artist,
        album: s.album,
        coverGradient: s.coverGradient,
        duration: s.duration,
      }));
    }
    return [...CURATED_FB_MUSIC_TRACKS, ...phoneSongs];
  }, []);

  // Refresh account state & run ban/friend-request lifecycle evaluations
  const syncFacebookState = useCallback(() => {
    const result = evaluateFacebookLifecycle(getSimulatedTime());
    const freshAccounts = readFacebookAccounts();
    setAccounts(freshAccounts);
    const activeId = activeAccount?.id || getActiveFacebookAccount()?.id;
    if (activeId) {
      const matched = freshAccounts.find((a) => a.id === activeId) || null;
      setActiveAccount(matched);
    }
    if (result.acceptedFriends.length > 0) {
      setInAppNotifications((prev) => [
        ...result.acceptedFriends.map((af) => ({
          id: `friend_acc_${Date.now()}_${af.friendName}`,
          text: `${af.friendName} accepted your friend request. You can now message them on Messenger.`,
          time: 'Just now',
          unread: true,
        })),
        ...prev,
      ]);
    }
  }, [activeAccount?.id]);

  useEffect(() => {
    syncFacebookState();
  }, [systemTime, syncFacebookState]);

  useEffect(() => {
    const onStateChanged = () => {
      const freshAccounts = readFacebookAccounts();
      setAccounts(freshAccounts);
      const activeId = activeAccount?.id || getActiveFacebookAccount()?.id;
      if (activeId) {
        setActiveAccount(freshAccounts.find((a) => a.id === activeId) || null);
      }
      // Sync OTP code & resend state if Everythingfb.com triggered a resend while user was in Safari
      const latestPending = readPendingFacebookSignup();
      if (latestPending && latestPending.verificationCode) {
        setExpectedCode(latestPending.verificationCode);
      }
      if (efbItemId) {
        const rec = readEverythingFbOtpRecords().find((r) => r.id === efbItemId);
        if (rec) {
          if (rec.otpCode) setExpectedCode(rec.otpCode);
          setResendAttempts(rec.resendAttempts);
          setResendAvailableAt(rec.resendAvailableAt);
        }
      }
      setMessengerSyncVersion((v) => v + 1);
    };
    window.addEventListener(FB_STATE_EVENT, onStateChanged);
    window.addEventListener(EFB_STATE_EVENT, onStateChanged);
    window.addEventListener('meta_suite_state_changed', onStateChanged);
    return () => {
      window.removeEventListener(FB_STATE_EVENT, onStateChanged);
      window.removeEventListener(EFB_STATE_EVENT, onStateChanged);
      window.removeEventListener('meta_suite_state_changed', onStateChanged);
    };
  }, [activeAccount?.id, efbItemId]);

  // Subscribe to active Purely business cloud ads (shown slowly proportional to ad budget)
  useEffect(() => {
    if (!activeAccount?.id) return;
    const unsub = subscribeActiveCloudBusinessAds((ads) => {
      setCloudAds(ads);
    });
    return () => unsub();
  }, [activeAccount?.id]);

  // Gradually reveal cloud ads over time rather than flooding the timeline
  useEffect(() => {
    if (cloudAds.length <= 1) {
      setVisibleCloudAdCount(1);
      return;
    }
    const id = window.setInterval(() => {
      setVisibleCloudAdCount((prev) => (prev < Math.min(cloudAds.length, 5) ? prev + 1 : prev));
    }, 30_000);
    return () => window.clearInterval(id);
  }, [cloudAds.length]);

  // Subscribe to active cloud ad inquiry thread when viewer opens Send message modal
  useEffect(() => {
    if (!activeCloudAdChat || !activeAccount?.id) {
      setActiveCloudThread(null);
      return;
    }
    const tid = makeCloudThreadId(activeCloudAdChat.cloudAdId, activeAccount.id);
    const unsub = subscribeSingleCloudThread(tid, (thread) => {
      setActiveCloudThread(thread);
    });
    return () => unsub();
  }, [activeCloudAdChat, activeAccount?.id]);

  // Live 1-second timer tick for OTP resend countdown (works with Skip Time!)
  useEffect(() => {
    if (signupStep !== 'verify') return;
    setResendNowTick(getSimulatedTime());
    const t = setInterval(() => setResendNowTick(getSimulatedTime()), 1000);
    return () => clearInterval(t);
  }, [signupStep, systemTime]);

  // Active switched Page identity (if user switched into one of their Pages)
  const activePage = useMemo<FacebookPage | null>(() => {
    if (!activeAccount?.activePageId) return null;
    return activeAccount.pages.find((p) => p.id === activeAccount.activePageId) || null;
  }, [activeAccount]);

  // Load persisted profile picture (and active Page picture) from IndexedDB
  useEffect(() => {
    let mounted = true;
    if (!activeAccount?.id) {
      setUserAvatarUrl(null);
      setActivePageAvatarUrl(null);
      return;
    }
    void getFacebookProfilePicture(activeAccount.id).then((url) => {
      if (mounted) setUserAvatarUrl(url);
    });
    setUserPosts(readFacebookUserPosts(activeAccount.id));
    return () => {
      mounted = false;
    };
  }, [activeAccount?.id]);

  useEffect(() => {
    let mounted = true;
    if (!activePage?.id) {
      setActivePageAvatarUrl(null);
      return;
    }
    void getFacebookPageAvatar(activePage.id).then((url) => {
      if (mounted) setActivePageAvatarUrl(url);
    });
    return () => {
      mounted = false;
    };
  }, [activePage?.id]);

  // Switch seamlessly between Personal Profile and any Created Page with "Switching profile..." screen
  const handleSwitchIdentity = useCallback(
    (targetPageId: string | null, openProfileAfter = false) => {
      if (!activeAccount) return;
      setProfileSwitcherOpen(false);
      setOwnProfileOpen(false);
      setViewingPageId(null);
      setIsSwitchingProfile(true);

      setTimeout(() => {
        const updated = updateFacebookAccount(activeAccount.id, (acc) => ({
          ...acc,
          activePageId: targetPageId,
        }));
        if (updated) {
          setActiveAccount(updated);
          setAccounts(readFacebookAccounts());
          if (openProfileAfter) {
            if (targetPageId) {
              setViewingPageId(targetPageId);
            } else {
              setOwnProfileOpen(true);
            }
          }
          const targetPage = targetPageId
            ? updated.pages.find((p) => p.id === targetPageId)
            : null;
          showToast(
            targetPage
              ? `Switched to ${targetPage.name}`
              : `Switched to ${updated.fullName}`
          );
        }
        setIsSwitchingProfile(false);
      }, 1300);
    },
    [activeAccount, showToast]
  );

  // Listen to OS VPN status & subscription tier changes
  useEffect(() => {
    const syncVpnRegion = () => {
      setRegionInfo(getFacebookCurrentRegion());
      setActiveVpnTier(getActiveVpnTierSpec());
      evaluateFacebookLifecycle(getSimulatedTime());
    };
    window.addEventListener('vpn_status_changed', syncVpnRegion);
    window.addEventListener(VPN_SUBSCRIPTION_EVENT, syncVpnRegion);
    window.addEventListener('storage', syncVpnRegion);
    return () => {
      window.removeEventListener('vpn_status_changed', syncVpnRegion);
      window.removeEventListener(VPN_SUBSCRIPTION_EVENT, syncVpnRegion);
      window.removeEventListener('storage', syncVpnRegion);
    };
  }, []);

  // Build / refresh a brand-new 1,200-post non-repeating feed session + 2,400 location-weighted friends
  const initializeFreshFeed = useCallback(
    (account: FacebookAccount | null, country: string, showSpinner = false) => {
      if (!account) return;
      if (showSpinner) setIsRefreshing(true);

      const session = new FacebookFeedSession(country, account.followedCreators);
      const firstBatch = session.getBatch(0, BATCH_SIZE);
      const initialFriendsBatch = session.getSuggestedFriendsBatch(0, 24);

      setFeedSession(session);
      setFeedPosts(firstBatch);
      setLoadedCount(firstBatch.length);
      setStories(session.generateStories(8));
      setSuggestedFriends(initialFriendsBatch);
      setSuggestedFriendsLoaded(initialFriendsBatch.length);
      setRemovedFriendIds({});
      setHiddenPostIds({});
      setLikedPostIds({});
      setSharedPostIncrements({});
      setExpandedCaptions({});

      if (showSpinner) {
        setTimeout(() => {
          setIsRefreshing(false);
        }, 320);
      }
    },
    []
  );

  const loadMoreSuggestedFriends = useCallback(() => {
    if (!feedSession) return;
    const nextChunk = feedSession.getSuggestedFriendsBatch(suggestedFriendsLoaded, 24);
    if (nextChunk.length === 0) return;
    setSuggestedFriends((prev) => [...prev, ...nextChunk]);
    setSuggestedFriendsLoaded((prev) => prev + nextChunk.length);
  }, [feedSession, suggestedFriendsLoaded]);

  // Fresh feed automatically on every app re-entry or VPN region switch
  useEffect(() => {
    if (activeAccount && signupStep !== 5) {
      initializeFreshFeed(activeAccount, regionInfo.country, false);
      setInAppNotifications([
        {
          id: 'fb_welcome_notif',
          text: `Welcome to Facebook, ${activeAccount.firstName}! Your ${regionInfo.country} feed is live with fresh posts.`,
          time: 'Just now',
          unread: true,
        },
        {
          id: 'fb_people_notif',
          text: `Tap any profile to view bio & posts, or add friends in the Friends tab.`,
          time: '2m',
          unread: true,
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccount?.id, regionInfo.country]);

  // Persist signup draft while in signup wizard (so user can check Gmail & return cleanly)
  useEffect(() => {
    if (authScreen === 'signup' && !activeAccount) {
      const draft: PendingFacebookSignup = {
        step: signupStep,
        firstName: suFirstName,
        lastName: suLastName,
        day: suDay,
        month: suMonth,
        year: suYear,
        gender: suGender,
        contactMethod: suContactMethod,
        email: suEmail,
        mobile: suMobile,
        password: suPassword,
        verificationCode: expectedCode,
        createdAccountId: createdAccountIdForStep5 || undefined,
        otpTarget,
        everythingFbItemId: efbItemId,
        everythingFbCountry: efbCountry,
        everythingFbDurability: efbDurability,
        resendAttempts,
        resendAvailableAt,
      };
      writePendingFacebookSignup(draft);
    }
  }, [
    authScreen,
    activeAccount,
    signupStep,
    suFirstName,
    suLastName,
    suDay,
    suMonth,
    suYear,
    suGender,
    suContactMethod,
    suEmail,
    suMobile,
    suPassword,
    expectedCode,
    createdAccountIdForStep5,
    otpTarget,
    efbItemId,
    efbCountry,
    efbDurability,
    resendAttempts,
    resendAvailableAt,
  ]);

  // Infinite scroll batch loader (20 posts at a time up to 1,200)
  const loadNextBatch = useCallback(() => {
    if (!feedSession) return;
    setLoadedCount((prev) => {
      if (prev >= feedSession.totalPosts) return prev;
      const nextChunk = feedSession.getBatch(prev, BATCH_SIZE);
      if (nextChunk.length === 0) return prev;
      setFeedPosts((current) => [...current, ...nextChunk]);
      return prev + nextChunk.length;
    });
  }, [feedSession]);

  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    const root = feedScrollRef.current;
    if (!sentinel || !root || activeTab !== 'home') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadNextBatch();
        }
      },
      { root, rootMargin: '260px 0px', threshold: 0.01 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadNextBatch, activeTab, feedPosts.length]);

  const followedCreatorIdSet = useMemo(() => {
    const set = new Set<string>();
    (activeAccount?.followedCreators || []).forEach((c) => set.add(c.creatorId));
    return set;
  }, [activeAccount?.followedCreators]);

  const friendIdSet = useMemo(() => {
    const set = new Set<string>();
    (activeAccount?.friends || []).forEach((f) => set.add(f.personId));
    return set;
  }, [activeAccount?.friends]);

  const pendingRequestIdSet = useMemo(() => {
    const set = new Set<string>();
    (activeAccount?.friendRequests || []).forEach((r) => set.add(r.personId));
    return set;
  }, [activeAccount?.friendRequests]);

  const [messengerSyncVersion, setMessengerSyncVersion] = useState(0);

  const unreadMessengerCount = useMemo(() => {
    if (!activeAccount) return 0;
    return readMessengerThreads(activeAccount.id).reduce((sum, t) => sum + (t.unreadCount || 0), 0);
  }, [activeAccount, messengerOpen, messengerSyncVersion]);

  const openCreatorProfile = useCallback(
    (creator: {
      creatorId: string;
      name: string;
      avatarUrl: string;
      avatarBg: string;
      verified: boolean;
      category: string;
      location?: string;
    }) => {
      if (!feedSession) return;
      const details = feedSession.getCreatorProfileDetails(creator);
      setViewingCreatorProfile(details);
    },
    [feedSession]
  );

  const openMessengerWithPeer = useCallback((peer?: MessengerPeerTarget | null) => {
    setMessengerTargetPeer(peer || null);
    setMessengerOpen(true);
  }, []);

  useEffect(() => {
    const checkToolLaunch = () => {
      const pending = readPendingToolDispatch();
      if (pending && pending.platform === 'Messenger' && activeAccount) {
        setMessengerOpen(true);
      }
    };
    checkToolLaunch();
    window.addEventListener(TOOLS_STATE_EVENT, checkToolLaunch);
    return () => window.removeEventListener(TOOLS_STATE_EVENT, checkToolLaunch);
  }, [activeAccount]);

  // =========================================================================
  // AUTH & SIGN-UP HANDLERS
  // =========================================================================

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = authenticateFacebookAccount(loginIdentifier, loginPassword);
    if ('error' in res) {
      setLoginError(res.error);
      return;
    }
    writePendingFacebookSignup(null);
    setAccounts(readFacebookAccounts());
    setActiveAccount(res.account);
    setLoginPassword('');
    addLog?.(`Facebook: Logged in as ${res.account.fullName}`);
  };

  const handleQuickLoginAccount = (acc: FacebookAccount) => {
    setActiveFacebookAccountId(acc.id);
    writePendingFacebookSignup(null);
    setActiveAccount(acc);
    addLog?.(`Facebook: Switched to ${acc.fullName}`);
  };

  const startNewSignup = () => {
    setSignupError(null);
    setResendNotice(null);
    setSuFirstName('');
    setSuLastName('');
    setSuDay(14);
    setSuMonth(5);
    setSuYear(2000);
    setSuGender('Male');
    setSuContactMethod('email');
    setSuEmail(getSimulatorGmailAddress());
    setSuMobile('');
    setSuPassword('');
    setExpectedCode('');
    setEnteredCode('');
    setPendingAvatarPreview(null);
    setPendingAvatarFile(null);
    setCreatedAccountIdForStep5(null);
    setSignupStep(1);
    setAuthScreen('signup');
  };

  const cancelSignupToLanding = () => {
    writePendingFacebookSignup(null);
    setSignupError(null);
    setAuthScreen('landing');
  };

  const handleSignupNextStep1 = () => {
    if (!suFirstName.trim() || !suLastName.trim()) {
      setSignupError('Please enter both your first name and last name.');
      return;
    }
    setSignupError(null);
    setSignupStep(2);
  };

  const handleSignupNextStep2 = () => {
    setSignupError(null);
    setSignupStep('gender');
  };

  const handleSignupNextGender = () => {
    setSignupError(null);
    setSignupStep(3);
  };

  const handleSignupNextStep3 = () => {
    if (suContactMethod === 'email') {
      const clean = suEmail.trim();
      if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
        setSignupError('Enter a valid email address (for example your simulator Gmail address).');
        return;
      }
    } else {
      const digits = suMobile.replace(/\D/g, '');
      if (digits.length < 7) {
        setSignupError('Enter a valid mobile number.');
        return;
      }
    }
    setSignupError(null);
    setSignupStep(4);
  };

  const handleSignupNextStep4 = () => {
    if (suPassword.length < 6) {
      setSignupError('Create a password with at least 6 characters.');
      return;
    }
    setSignupError(null);

    if (suContactMethod === 'email') {
      const code = generateFiveDigitVerificationCode();
      setExpectedCode(code);
      setEnteredCode('');
      setResendNotice(null);
      setResendAttempts(0);
      setResendAvailableAt(null);

      // Check if email was generated on Everythingfb.com
      const matchedEfb = findEverythingFbOtpItemByContact('email', suEmail.trim());
      if (matchedEfb) {
        deliverFacebookOtpToEverythingFb('email', suEmail.trim(), code);
        setOtpTarget('everythingfb');
        setEfbItemId(matchedEfb.id);
        setEfbCountry(matchedEfb.country);
        setEfbDurability(matchedEfb.durabilityScore);
        addLog?.(`Facebook: Sent 5-digit OTP to Everythingfb.com email (${suEmail.trim()})`);
      } else {
        setOtpTarget('gmail');
        setEfbItemId(null);
        setEfbCountry(null);
        setEfbDurability(null);
        // Inject verification email into simulator's Gmail app + trigger Dynamic Island / Lock Screen notification
        sendFacebookVerificationGmail({
          firstName: suFirstName.trim(),
          lastName: suLastName.trim(),
          email: suEmail.trim(),
          verificationCode: code,
        });
        addLog?.(`Facebook: Sent 5-digit confirmation code to Gmail (${suEmail.trim()})`);
      }
      setSignupStep('verify');
    } else {
      // Check if mobile number was generated on Everythingfb.com
      const matchedEfbNum = findEverythingFbOtpItemByContact('number', suMobile.trim());
      if (matchedEfbNum) {
        const code = generateFiveDigitVerificationCode();
        setExpectedCode(code);
        setEnteredCode('');
        setResendNotice(null);
        setResendAttempts(0);
        setResendAvailableAt(null);
        deliverFacebookOtpToEverythingFb('number', suMobile.trim(), code);
        setOtpTarget('everythingfb');
        setEfbItemId(matchedEfbNum.id);
        setEfbCountry(matchedEfbNum.country);
        setEfbDurability(matchedEfbNum.durabilityScore);
        addLog?.(`Facebook: Sent 5-digit SMS OTP to Everythingfb.com (${matchedEfbNum.value})`);
        setSignupStep('verify');
        return;
      }

      // Standard mobile signup creates account immediately and proceeds to Step 5 (Profile Picture)
      const created = createFacebookAccount({
        firstName: suFirstName,
        lastName: suLastName,
        gender: suGender,
        day: suDay,
        month: suMonth,
        year: suYear,
        contactMethod: 'mobile',
        mobile: suMobile,
        password: suPassword,
      });
      setAccounts(readFacebookAccounts());
      setCreatedAccountIdForStep5(created.id);
      setSignupStep(5);
      addLog?.(`Facebook: Account created for ${created.fullName}`);
    }
  };

  const handleResendVerificationCode = () => {
    const nowSim = getSimulatedTime();
    const cd = getResendCooldownRemainingMs({ resendAttempts, resendAvailableAt }, nowSim);
    if (cd.remainingMs > 0) {
      setSignupError(
        cd.is24HourLock
          ? `Maximum 3 resend attempts reached. Wait ${formatCooldownTimer(cd.remainingMs)} (24h limit).`
          : `Please wait ${formatCooldownTimer(cd.remainingMs)} before requesting a new code.`
      );
      return;
    }

    const newCode = generateFiveDigitVerificationCode();
    setSignupError(null);
    setEnteredCode('');

    if (otpTarget === 'everythingfb' && efbItemId) {
      const res = triggerEverythingFbResendOtp(efbItemId, newCode);
      if (!res.ok) {
        setSignupError('error' in res ? res.error : 'Resend temporarily locked.');
        return;
      }
      setExpectedCode(res.code);
      setResendAttempts(res.item.resendAttempts);
      setResendAvailableAt(res.item.resendAvailableAt);
      setResendNotice(
        `A fresh 5-digit code was sent to Everythingfb.com (${suContactMethod === 'mobile' ? suMobile : suEmail}).`
      );
      return;
    }

    const nextAttempts = cd.attemptsUsed + 1;
    const nextCooldownMs = nextAttempts >= 3 ? RESEND_LONG_COOLDOWN_MS : RESEND_SHORT_COOLDOWN_MS;
    setExpectedCode(newCode);
    setResendAttempts(nextAttempts);
    setResendAvailableAt(nowSim + nextCooldownMs);
    sendFacebookVerificationGmail({
      firstName: suFirstName.trim(),
      lastName: suLastName.trim(),
      email: suEmail.trim(),
      verificationCode: newCode,
    });
    setResendNotice(`A fresh 5-digit code was sent to ${suEmail.trim()}. Check your Gmail app.`);
  };

  const handleVerifyEmailCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = enteredCode.replace(/\D/g, '');
    if (cleaned.length !== 5) {
      setSignupError(
        otpTarget === 'everythingfb'
          ? 'Enter the exact 5-digit OTP shown on Everythingfb.com.'
          : 'Enter the 5-digit confirmation code from your Gmail.'
      );
      return;
    }
    if (cleaned !== expectedCode) {
      setSignupError(
        otpTarget === 'everythingfb'
          ? 'That OTP code does not match. Check Everythingfb.com in Safari for the latest 5-digit code.'
          : 'That confirmation code is incorrect. Open Gmail to check the latest 5-digit code from Facebook.'
      );
      return;
    }

    setSignupError(null);
    const created = createFacebookAccount({
      firstName: suFirstName,
      lastName: suLastName,
      gender: suGender,
      day: suDay,
      month: suMonth,
      year: suYear,
      contactMethod: suContactMethod,
      email: suContactMethod === 'email' ? suEmail.trim() : undefined,
      mobile: suContactMethod === 'mobile' ? suMobile.trim() : undefined,
      password: suPassword,
      accountCountry: efbCountry && efbCountry !== 'Global' ? efbCountry : undefined,
      durabilityScore: efbDurability ?? undefined,
      fromVirtualNumber: otpTarget === 'everythingfb' && suContactMethod === 'mobile',
    });
    setAccounts(readFacebookAccounts());
    setCreatedAccountIdForStep5(created.id);
    setSignupStep(5);
    addLog?.(
      `Facebook: ${suContactMethod === 'mobile' ? 'Number' : 'Email'} verified and account created for ${created.fullName}`
    );
  };

  const handleSelectStep5Avatar = (file: File | undefined) => {
    if (!file) return;
    setPendingAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const finalizeStep5ProfilePicture = async (skip: boolean) => {
    const targetId = createdAccountIdForStep5 || getActiveFacebookAccount()?.id;
    if (!targetId) {
      writePendingFacebookSignup(null);
      setAuthScreen('landing');
      return;
    }

    if (!skip && pendingAvatarFile) {
      setIsSavingAvatar(true);
      try {
        const savedDataUrl = await saveFacebookProfilePicture(targetId, pendingAvatarFile);
        const updated = updateFacebookAccount(targetId, (acc) => ({
          ...acc,
          hasProfilePicture: true,
        }));
        setUserAvatarUrl(savedDataUrl);
        if (updated) {
          setActiveAccount(updated);
          setAccounts(readFacebookAccounts());
        }
      } catch {
        showToast('Could not save photo, continuing without it.');
      } finally {
        setIsSavingAvatar(false);
      }
    } else {
      const fresh = readFacebookAccounts().find((a) => a.id === targetId) || null;
      setActiveAccount(fresh);
    }

    writePendingFacebookSignup(null);
    setPendingAvatarFile(null);
    setPendingAvatarPreview(null);
    setCreatedAccountIdForStep5(null);
    setAuthScreen('landing');
    setActiveTab('home');
  };

  const handleUpdateMenuProfilePicture = async (file: File | undefined) => {
    if (!file || !activeAccount) return;
    try {
      const savedUrl = await saveFacebookProfilePicture(activeAccount.id, file);
      const updated = updateFacebookAccount(activeAccount.id, (acc) => ({
        ...acc,
        hasProfilePicture: true,
      }));
      setUserAvatarUrl(savedUrl);
      if (updated) {
        setActiveAccount(updated);
        setAccounts(readFacebookAccounts());
      }
      showToast('Profile picture saved permanently.');
    } catch {
      showToast('Failed to save profile picture.');
    }
  };

  const handleLogout = () => {
    setActiveFacebookAccountId(null);
    setActiveAccount(null);
    setUserAvatarUrl(null);
    setOwnProfileOpen(false);
    setViewingCreatorProfile(null);
    setViewingPageId(null);
    setPageWizardOpen(false);
    setMessengerOpen(false);
    setAuthScreen('landing');
    setLoginError(null);
    setActiveTab('home');
  };

  // =========================================================================
  // FEED & FRIEND INTERACTION HANDLERS
  // =========================================================================

  const handleRefreshFeed = useCallback(() => {
    if (!activeAccount) return;
    const freshAcc = readFacebookAccounts().find((a) => a.id === activeAccount.id) || activeAccount;
    setActiveAccount(freshAcc);
    initializeFreshFeed(freshAcc, regionInfo.country, true);
    if (feedScrollRef.current) {
      feedScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    showToast(`Feed refreshed · ${regionInfo.country}`);
  }, [activeAccount, initializeFreshFeed, regionInfo.country, showToast]);

  const handleFollowToggle = (creator: {
    creatorId: string;
    name: string;
    avatarUrl: string;
    verified: boolean;
    category: string;
    region: string;
  }) => {
    if (!activeAccount) return;
    const { account: updated, isNowFollowing } = toggleFollowFacebookCreator(
      activeAccount.id,
      creator
    );
    if (updated) {
      setActiveAccount(updated);
      setAccounts(readFacebookAccounts());
      showToast(
        isNowFollowing
          ? `Following ${creator.name}`
          : `Unfollowed ${creator.name}`
      );
      if (isNowFollowing) {
        setInAppNotifications((prev) => [
          {
            id: `follow_${Date.now()}`,
            text: `You started following ${creator.name}. Their new posts will appear in future feed refreshes.`,
            time: 'Just now',
            unread: true,
          },
          ...prev,
        ]);
      }
    }
  };

  const handleSendFriendReq = (person: {
    personId: string;
    name: string;
    avatarUrl: string;
    avatarBg: string;
    location: string;
    verified: boolean;
    category: string;
    mutualCount: number;
  }) => {
    if (!activeAccount) return;
    const updated = sendFacebookFriendRequest(activeAccount.id, person);
    if (updated) {
      setActiveAccount(updated);
      setAccounts(readFacebookAccounts());
      showToast(`Friend request sent to ${person.name}`);
    }
  };

  const handleCancelFriendReq = (personId: string, name: string) => {
    if (!activeAccount) return;
    const updated = cancelFacebookFriendRequest(activeAccount.id, personId);
    if (updated) {
      setActiveAccount(updated);
      setAccounts(readFacebookAccounts());
      showToast(`Canceled request to ${name}`);
    }
  };

  const handleConfirmDeleteAccount = () => {
    if (!activeAccount || isDeletingAccount) return;
    const targetId = activeAccount.id;
    const targetName = activeAccount.fullName;
    setIsDeletingAccount(true);
    window.setTimeout(async () => {
      await deleteFacebookAccountPermanently(targetId);
      setIsDeletingAccount(false);
      setDeleteAccountModalOpen(false);
      setViewingPageId(null);
      setOwnProfileOpen(false);
      setActiveAccount(null);
      setAccounts(readFacebookAccounts());
      setAuthScreen('landing');
      setLoginIdentifier('');
      setLoginPassword('');
      showToast(`${targetName} has been permanently deleted.`);
      addLog?.(`Facebook: Permanently deleted account ${targetName}.`);
    }, 3000);
  };

  const handlePublishUserPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAccount) return;
    if (!composerText.trim() && composerPhotos.length === 0 && !composerMusicTrack) return;

    const targetPage =
      (viewingPageId ? activeAccount.pages.find((p) => p.id === viewingPageId) : null) ||
      activePage;

    setIsPublishingPost(true);
    try {
      const mediaKeys: string[] = [];
      for (let i = 0; i < composerPhotos.length; i++) {
        const key = `u_${activeAccount.id}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`;
        await saveFacebookPostMedia(key, composerPhotos[i].file);
        mediaKeys.push(key);
      }
      const mediaKey = mediaKeys[0];

      const newPost: FacebookUserPost = {
        id: `fb_upost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        accountId: activeAccount.id,
        authorName: targetPage ? targetPage.name : activeAccount.fullName,
        pageId: targetPage ? targetPage.id : undefined,
        text: composerText.trim(),
        bgGradient:
          mediaKeys.length === 0 && !composerMusicTrack && composerBg ? composerBg : undefined,
        mediaKey,
        ...(mediaKeys.length > 0 ? { mediaKeys } : {}),
        musicTrack: composerMusicTrack || undefined,
        createdAt: getSimulatedTime(),
        likes: 1,
        likedByMe: false,
        comments: [],
        shares: 0,
      };

      saveFacebookUserPost(newPost);
      setUserPosts((prev) => [newPost, ...prev]);
      setComposerText('');
      setComposerBg('');
      setComposerPhotos([]);
      setComposerMusicTrack(null);
      setMusicPickerOpen(false);
      setComposerOpen(false);
      showToast(
        targetPage ? `Published on ${targetPage.name}.` : 'Post published to your feed.'
      );
      onTriggerNotification?.(
        'Facebook',
        targetPage
          ? `${targetPage.name} published a new post.`
          : `${activeAccount.firstName}, your post is now live.`
      );
    } finally {
      setIsPublishingPost(false);
    }
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCommentPost || !activeAccount || !commentInput.trim()) return;
    const newComment: GeneratedFacebookComment = {
      id: `my_cmt_${Date.now()}`,
      author: activeAccount.fullName,
      avatarSeed: activeAccount.id,
      text: commentInput.trim(),
      timeLabel: 'Just now',
      likes: 0,
    };
    setCustomCommentsByPost((prev) => ({
      ...prev,
      [activeCommentPost.id]: [...(prev[activeCommentPost.id] || []), newComment],
    }));
    setCommentInput('');
  };

  // Pull-to-refresh touch/pointer tracking at top of feed
  const handleFeedTouchStart = (e: React.TouchEvent) => {
    if (feedScrollRef.current && feedScrollRef.current.scrollTop <= 2) {
      pullStartYRef.current = e.touches[0].clientY;
    } else {
      pullStartYRef.current = null;
    }
  };

  const handleFeedTouchMove = (e: React.TouchEvent) => {
    if (pullStartYRef.current === null) return;
    const delta = e.touches[0].clientY - pullStartYRef.current;
    if (delta > 0) {
      setPullDistance(Math.min(72, Math.round(delta * 0.45)));
    }
  };

  const handleFeedTouchEnd = () => {
    if (pullDistance >= 52) {
      handleRefreshFeed();
    }
    setPullDistance(0);
    pullStartYRef.current = null;
  };

  // Filtered feed for search / Video tab
  const visibleFeedPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return feedPosts.filter((post) => {
      if (hiddenPostIds[post.id]) return false;
      if (activeTab === 'video' && post.visual?.kind !== 'reel-preview') return false;
      if (!q) return true;
      return (
        post.authorName.toLowerCase().includes(q) ||
        (post.fullCaption || post.caption).toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q)
      );
    });
  }, [feedPosts, hiddenPostIds, activeTab, searchQuery]);

  // Theme surface tokens
  const surfaceBg = isDark ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-white text-[#050505]';
  const cardBg = isDark ? 'bg-[#242526]' : 'bg-white';
  const gutterBg = isDark ? 'bg-[#111213]' : 'bg-[#E4E6EB]';
  const mutedText = isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]';
  const hairline = isDark ? 'border-[#3E4042]' : 'border-[#CED0D4]/80';
  const inputBg = isDark
    ? 'bg-[#3A3B3C] border-[#4E4F50] text-white placeholder-[#B0B3B8]'
    : 'bg-[#F5F6F7] border-[#CCD0D5] text-[#050505] placeholder-[#65676B]';

  // =========================================================================
  // RENDER: ONBOARDING & AUTHENTICATION (LANDING + MULTI-STEP SIGN-UP)
  // =========================================================================

  const isOnboardingActive = !activeAccount || (authScreen === 'signup' && signupStep === 5);

  if (isOnboardingActive) {
    const calculatedAge = Math.max(13, CURRENT_YEAR - suYear);

    if (authScreen === 'landing') {
      return (
        <div
          id="facebook_landing_screen"
          className={`flex flex-col h-full pt-12 px-5 pb-6 overflow-y-auto select-none ${
            isDark
              ? 'bg-gradient-to-b from-[#18191A] via-[#1C1E21] to-[#18191A] text-white'
              : 'bg-gradient-to-b from-[#F0F6FF] via-white to-[#F7F9FC] text-[#050505]'
          }`}
        >
          {/* Top utility row: Region & Theme toggle */}
          <div className="flex items-center justify-between mb-4">
            <span className={`text-[11px] font-medium ${mutedText}`}>
              English ({regionInfo.country})
            </span>
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              aria-label="Toggle dark mode"
              className={`min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center transition cursor-pointer ${
                isDark ? 'bg-white/10 text-zinc-200' : 'bg-black/5 text-zinc-700'
              }`}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {/* Iconic Facebook Blue Circle Mark */}
          <div className="flex flex-col items-center justify-center mt-5 mb-7">
            <div className="w-16 h-16 rounded-full bg-[#1877F2] flex items-center justify-center shadow-[0_8px_24px_rgba(24,119,242,0.35)]">
              <svg viewBox="0 0 36 36" className="w-11 h-11 text-white" fill="currentColor">
                <path d="M21.2 33V20.2h4.3l.7-5h-5v-3.2c0-1.4.4-2.4 2.5-2.4h2.6V5.1c-.5-.1-2-.2-3.9-.2-3.8 0-6.5 2.3-6.5 6.6v3.7h-4.3v5h4.3V33h5.3z" />
              </svg>
            </div>
            <h1 className="mt-3 text-[22px] font-extrabold tracking-tight text-[#1877F2]">
              facebook
            </h1>
          </div>

          {/* Saved Accounts Quick Login (if any exist in localStorage.fbAccounts) */}
          {accounts.length > 0 && (
            <div className="mb-5 space-y-2">
              <p className={`text-[11px] font-semibold ${mutedText}`}>Saved accounts on this iPhone</p>
              <div className="space-y-2">
                {accounts.slice(0, 3).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => handleQuickLoginAccount(acc)}
                    className={`w-full min-h-[52px] px-3 py-2 rounded-xl border flex items-center justify-between text-left transition active:scale-[0.99] cursor-pointer ${
                      isDark
                        ? 'bg-[#242526] border-[#3E4042] hover:bg-[#303234]'
                        : 'bg-white border-[#DADDE1] hover:bg-[#F7F8FA]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <DefaultSilhouetteAvatar sizeClass="w-9 h-9" isDark={isDark} />
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold truncate">{acc.fullName}</p>
                        <p className={`text-[11px] truncate ${mutedText}`}>
                          {acc.email || acc.mobile}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#1877F2] shrink-0">Log in</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Classic Login Form */}
          <form onSubmit={handleLoginSubmit} className="space-y-3">
            <input
              id="fb_login_identifier"
              type="text"
              value={loginIdentifier}
              onChange={(e) => setLoginIdentifier(e.target.value)}
              placeholder="Mobile number or email"
              autoComplete="username"
              className={`w-full min-h-[48px] px-3.5 rounded-xl border text-[14px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
            />
            <div className="relative">
              <input
                id="fb_login_password"
                type={showLoginPassword ? 'text' : 'password'}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Password"
                autoComplete="current-password"
                className={`w-full min-h-[48px] pl-3.5 pr-11 rounded-xl border text-[14px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
              />
              <button
                type="button"
                onClick={() => setShowLoginPassword((v) => !v)}
                aria-label="Toggle password visibility"
                className={`absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center ${mutedText}`}
              >
                {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {loginError && (
              <p className="text-[12px] font-medium text-rose-500 px-1 leading-snug">
                {loginError}
              </p>
            )}

            <button
              id="fb_login_submit_btn"
              type="submit"
              className="w-full min-h-[46px] rounded-full bg-[#1877F2] hover:bg-[#166FE5] active:scale-[0.99] text-white font-semibold text-[15px] transition shadow-sm cursor-pointer"
            >
              Log in
            </button>
          </form>

          <div className="mt-auto pt-8 space-y-4">
            <button
              id="fb_create_new_account_btn"
              type="button"
              onClick={startNewSignup}
              className={`w-full min-h-[46px] rounded-full border font-semibold text-[14.5px] transition active:scale-[0.99] cursor-pointer ${
                isDark
                  ? 'border-[#1877F2] text-[#4599FF] hover:bg-[#1877F2]/10'
                  : 'border-[#1877F2] text-[#1877F2] hover:bg-[#1877F2]/5'
              }`}
            >
              Create new account
            </button>

            {/* Meta wordmark footer */}
            <div className={`flex items-center justify-center gap-1.5 text-[12px] font-semibold ${mutedText}`}>
              <svg viewBox="0 0 28 18" className="w-5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path d="M4.5 13.5C2.5 13.5 1.8 11.5 2.4 9.1C3.1 6.2 5.4 3.5 7.8 3.5C10.3 3.5 12 6.5 14 9.5C16 12.5 17.7 14.5 20.2 14.5C22.6 14.5 24.9 11.8 25.6 8.9C26.2 6.5 25.5 4.5 23.5 4.5C21 4.5 19.3 7.5 17.3 10.5C15.3 13.5 13.6 14.5 11.1 14.5" strokeLinecap="round" />
              </svg>
              <span>Meta</span>
            </div>
          </div>
        </div>
      );
    }

    // MULTI-STEP SIGN-UP WIZARD (7 steps including Male/Female gender selection)
    const stepProgressIndex =
      signupStep === 1
        ? 1
        : signupStep === 2
          ? 2
          : signupStep === 'gender'
            ? 3
            : signupStep === 3
              ? 4
              : signupStep === 4
                ? 5
                : signupStep === 'verify'
                  ? 6
                  : 7;

    return (
      <div
        id="facebook_signup_wizard"
        className={`flex flex-col h-full pt-12 px-5 pb-6 overflow-y-auto select-none ${
          isDark ? 'bg-[#18191A] text-white' : 'bg-[#F8FAFC] text-[#050505]'
        }`}
      >
        {/* Top Back Navigation & Thin Progress Bar */}
        <div className="flex items-center justify-between mb-3">
          {signupStep !== 5 ? (
            <button
              type="button"
              onClick={() => {
                setSignupError(null);
                if (signupStep === 1) cancelSignupToLanding();
                else if (signupStep === 2) setSignupStep(1);
                else if (signupStep === 'gender') setSignupStep(2);
                else if (signupStep === 3) setSignupStep('gender');
                else if (signupStep === 4) setSignupStep(3);
                else if (signupStep === 'verify') setSignupStep(4);
              }}
              className="min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              aria-label="Go back"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          ) : (
            <div className="w-10" />
          )}
          <span className={`text-[12px] font-semibold ${mutedText}`}>
            Step {stepProgressIndex} of 7
          </span>
          <div className="w-10" />
        </div>

        <div className={`w-full h-1 rounded-full overflow-hidden mb-5 ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
          <div
            className="h-full bg-[#1877F2] transition-all duration-200"
            style={{ width: `${(stepProgressIndex / 7) * 100}%` }}
          />
        </div>

        {/* STEP 1: NAME */}
        {signupStep === 1 && (
          <div className="flex flex-col flex-1">
            <h2 className="text-[22px] font-bold tracking-tight">What&apos;s your name?</h2>
            <p className={`text-[13px] mt-1.5 leading-snug ${mutedText}`}>
              Enter the name you use in real life.
            </p>

            <div className="grid grid-cols-2 gap-3 mt-5">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>First name</label>
                <input
                  id="fb_signup_first_name"
                  type="text"
                  value={suFirstName}
                  onChange={(e) => setSuFirstName(e.target.value)}
                  placeholder="First name"
                  className={`w-full min-h-[46px] px-3 rounded-xl border text-[14px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Last name</label>
                <input
                  id="fb_signup_last_name"
                  type="text"
                  value={suLastName}
                  onChange={(e) => setSuLastName(e.target.value)}
                  placeholder="Last name"
                  className={`w-full min-h-[46px] px-3 rounded-xl border text-[14px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                />
              </div>
            </div>

            {signupError && <p className="text-[12px] text-rose-500 mt-3 font-medium">{signupError}</p>}

            <button
              id="fb_signup_step1_next"
              type="button"
              onClick={handleSignupNextStep1}
              className="w-full min-h-[46px] mt-6 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] cursor-pointer"
            >
              Next
            </button>

            <button
              type="button"
              onClick={cancelSignupToLanding}
              className="mt-auto pt-6 text-center text-[13px] font-semibold text-[#1877F2] cursor-pointer"
            >
              Already have an account?
            </button>
          </div>
        )}

        {/* STEP 2: BIRTHDAY */}
        {signupStep === 2 && (
          <div className="flex flex-col flex-1">
            <h2 className="text-[22px] font-bold tracking-tight">What&apos;s your birthday?</h2>
            <p className={`text-[13px] mt-1.5 leading-snug ${mutedText}`}>
              Choose your date of birth. You can always make this private later.
            </p>

            <div className="grid grid-cols-3 gap-2.5 mt-5">
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Day</label>
                <select
                  id="fb_signup_day"
                  value={suDay}
                  onChange={(e) => setSuDay(Number(e.target.value))}
                  className={`w-full min-h-[46px] px-2.5 rounded-xl border text-[13.5px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Month</label>
                <select
                  id="fb_signup_month"
                  value={suMonth}
                  onChange={(e) => setSuMonth(Number(e.target.value))}
                  className={`w-full min-h-[46px] px-2 rounded-xl border text-[13.5px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                >
                  {MONTHS.map((m, i) => (
                    <option key={m} value={i + 1}>{m.slice(0, 3)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-[11px] font-semibold mb-1 ${mutedText}`}>Year</label>
                <select
                  id="fb_signup_year"
                  value={suYear}
                  onChange={(e) => setSuYear(Number(e.target.value))}
                  className={`w-full min-h-[46px] px-2 rounded-xl border text-[13.5px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                >
                  {YEARS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className={`mt-4 px-3.5 py-2.5 rounded-xl border text-[13px] flex items-center justify-between ${hairline} ${cardBg}`}>
              <span className={mutedText}>
                {MONTHS[suMonth - 1]} {suDay}, {suYear}
              </span>
              <span className="font-semibold tabular-nums">{calculatedAge} years old</span>
            </div>

            <button
              id="fb_signup_step2_next"
              type="button"
              onClick={handleSignupNextStep2}
              className="w-full min-h-[46px] mt-6 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] cursor-pointer"
            >
              Continue
            </button>
          </div>
        )}

        {/* STEP 2B: GENDER (MALE / FEMALE) */}
        {signupStep === 'gender' && (
          <div className="flex flex-col flex-1">
            <h2 className="text-[22px] font-bold tracking-tight">What&apos;s your gender?</h2>
            <p className={`text-[13px] mt-1.5 leading-snug ${mutedText}`}>
              You can change who sees your gender on your profile later.
            </p>

            <div className="mt-5 space-y-2.5">
              {(['Female', 'Male'] as FacebookGender[]).map((g) => {
                const selected = suGender === g;
                return (
                  <button
                    key={g}
                    id={`fb_signup_gender_${g.toLowerCase()}`}
                    type="button"
                    onClick={() => setSuGender(g)}
                    className={`w-full min-h-[54px] px-4 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                      selected
                        ? 'border-[#1877F2] bg-[#1877F2]/10'
                        : isDark
                          ? 'bg-[#242526] border-[#3E4042]'
                          : 'bg-white border-[#CCD0D5]'
                    }`}
                  >
                    <span className="text-[15px] font-semibold">{g}</span>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                        selected ? 'border-[#1877F2]' : 'border-zinc-400'
                      }`}
                    >
                      {selected && <span className="w-2.5 h-2.5 rounded-full bg-[#1877F2]" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              id="fb_signup_gender_next"
              type="button"
              onClick={handleSignupNextGender}
              className="w-full min-h-[46px] mt-6 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] cursor-pointer"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 3: CONTACT (EMAIL OR MOBILE TOGGLE) */}
        {signupStep === 3 && (
          <div className="flex flex-col flex-1">
            <h2 className="text-[22px] font-bold tracking-tight">
              {suContactMethod === 'email' ? "What's your email?" : "What's your mobile number?"}
            </h2>
            <p className={`text-[13px] mt-1.5 leading-snug ${mutedText}`}>
              {suContactMethod === 'email'
                ? 'Enter the email where you can be reached. We will send a 5-digit confirmation code to your Gmail app.'
                : 'Enter the mobile number where you can be contacted. No one will see this on your profile.'}
            </p>

            {/* Segmented Mode Toggle */}
            <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl mt-5 ${isDark ? 'bg-[#242526]' : 'bg-[#E4E6EB]'}`}>
              <button
                type="button"
                onClick={() => {
                  setSuContactMethod('email');
                  setSignupError(null);
                }}
                className={`min-h-[38px] rounded-lg text-[12.5px] font-semibold transition cursor-pointer ${
                  suContactMethod === 'email'
                    ? isDark ? 'bg-[#3A3B3C] text-white shadow-xs' : 'bg-white text-[#1877F2] shadow-xs'
                    : mutedText
                }`}
              >
                Sign up with email
              </button>
              <button
                type="button"
                onClick={() => {
                  setSuContactMethod('mobile');
                  setSignupError(null);
                }}
                className={`min-h-[38px] rounded-lg text-[12.5px] font-semibold transition cursor-pointer ${
                  suContactMethod === 'mobile'
                    ? isDark ? 'bg-[#3A3B3C] text-white shadow-xs' : 'bg-white text-[#1877F2] shadow-xs'
                    : mutedText
                }`}
              >
                Sign up with mobile
              </button>
            </div>

            {suContactMethod === 'email' ? (
              <div className="mt-4 space-y-2">
                <input
                  id="fb_signup_email"
                  type="email"
                  value={suEmail}
                  onChange={(e) => setSuEmail(e.target.value)}
                  placeholder="Email address"
                  className={`w-full min-h-[48px] px-3.5 rounded-xl border text-[14px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                />
                <button
                  type="button"
                  onClick={() => setSuEmail(getSimulatorGmailAddress())}
                  className="text-[11.5px] font-medium text-[#1877F2] hover:underline cursor-pointer"
                >
                  Use simulator Gmail: {getSimulatorGmailAddress()}
                </button>
              </div>
            ) : (
              <div className="mt-4">
                <input
                  id="fb_signup_mobile"
                  type="tel"
                  value={suMobile}
                  onChange={(e) => setSuMobile(e.target.value)}
                  placeholder="Mobile number (e.g. +234 803 000 0000)"
                  className={`w-full min-h-[48px] px-3.5 rounded-xl border text-[14px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                />
              </div>
            )}

            {signupError && <p className="text-[12px] text-rose-500 mt-3 font-medium">{signupError}</p>}

            <button
              id="fb_signup_step3_next"
              type="button"
              onClick={handleSignupNextStep3}
              className="w-full min-h-[46px] mt-6 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] cursor-pointer"
            >
              Next
            </button>
          </div>
        )}

        {/* STEP 4: PASSWORD */}
        {signupStep === 4 && (
          <div className="flex flex-col flex-1">
            <h2 className="text-[22px] font-bold tracking-tight">Create a password</h2>
            <p className={`text-[13px] mt-1.5 leading-snug ${mutedText}`}>
              Create a password with at least 6 letters or numbers. It should be something others can&apos;t guess.
            </p>

            <div className="relative mt-5">
              <input
                id="fb_signup_password"
                type={showSuPassword ? 'text' : 'password'}
                value={suPassword}
                onChange={(e) => setSuPassword(e.target.value)}
                placeholder="Password"
                className={`w-full min-h-[48px] pl-3.5 pr-11 rounded-xl border text-[14px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
              />
              <button
                type="button"
                onClick={() => setShowSuPassword((v) => !v)}
                aria-label="Toggle password visibility"
                className={`absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center ${mutedText}`}
              >
                {showSuPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {signupError && <p className="text-[12px] text-rose-500 mt-3 font-medium">{signupError}</p>}

            <button
              id="fb_signup_step4_next"
              type="button"
              onClick={handleSignupNextStep4}
              className="w-full min-h-[46px] mt-6 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] cursor-pointer"
            >
              Continue
            </button>
          </div>
        )}

        {/* STEP 4B: 5-DIGIT VERIFICATION CODE (GMAIL OR EVERYTHINGFB.COM) */}
        {signupStep === 'verify' && (() => {
          const cd = getResendCooldownRemainingMs({ resendAttempts, resendAvailableAt }, resendNowTick);
          const targetContact = suContactMethod === 'mobile' ? suMobile : suEmail;
          return (
            <form onSubmit={handleVerifyEmailCode} className="flex flex-col flex-1">
              <h2 className="text-[22px] font-bold tracking-tight">Enter the confirmation code</h2>
              <p className={`text-[13px] mt-1.5 leading-snug ${mutedText}`}>
                To confirm your account, enter the 5-digit code we sent to{' '}
                <span className={isDark ? 'text-white font-semibold' : 'text-[#050505] font-semibold'}>
                  {targetContact}
                </span>
                {otpTarget === 'everythingfb' ? ' via Everythingfb.com.' : '.'}
              </p>

              <div className="mt-5">
                <label className={`block text-[11px] font-semibold mb-1.5 ${mutedText}`}>
                  Confirmation code
                </label>
                <input
                  id="fb_signup_verify_code_input"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={enteredCode}
                  onChange={(e) => setEnteredCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
                  placeholder="Enter 5-digit code"
                  className={`w-full min-h-[52px] px-4 rounded-xl border text-center text-[20px] font-bold tracking-[0.35em] font-mono tabular-nums focus:outline-none focus:border-[#1877F2] ${inputBg}`}
                />
              </div>

              {signupError && (
                <p className="text-[12px] text-rose-500 mt-3 font-medium leading-snug">
                  {signupError}
                </p>
              )}
              {resendNotice && (
                <p className="text-[12px] text-emerald-600 dark:text-emerald-400 mt-3 font-medium leading-snug">
                  {resendNotice}
                </p>
              )}

              <button
                id="fb_signup_verify_submit"
                type="submit"
                className="w-full min-h-[46px] mt-6 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] cursor-pointer"
              >
                Confirm account
              </button>

              <div className="mt-3 space-y-2.5">
                {setActiveApp && (
                  <button
                    id="fb_open_gmail_shortcut"
                    type="button"
                    onClick={() => setActiveApp(otpTarget === 'everythingfb' ? 'safari' : 'mail')}
                    className={`w-full min-h-[44px] rounded-full border font-semibold text-[13.5px] flex items-center justify-center gap-2 transition cursor-pointer ${
                      isDark
                        ? 'border-[#3E4042] bg-[#242526] text-white hover:bg-[#303234]'
                        : 'border-[#CCD0D5] bg-white text-[#050505] hover:bg-[#F2F3F5]'
                    }`}
                  >
                    <Mail className="w-4 h-4 text-[#1877F2]" />
                    <span>
                      {otpTarget === 'everythingfb'
                        ? 'Open Safari (Everythingfb.com) to read OTP'
                        : 'Open Gmail to read code'}
                    </span>
                  </button>
                )}

                <div className="text-center space-y-1">
                  <button
                    type="button"
                    disabled={cd.remainingMs > 0}
                    onClick={handleResendVerificationCode}
                    className="w-full min-h-[40px] text-[13px] font-semibold text-[#1877F2] hover:underline disabled:opacity-45 disabled:no-underline cursor-pointer"
                  >
                    I didn&apos;t get the code · Resend code
                  </button>
                  {cd.remainingMs > 0 && (
                    <p className={`text-[11.5px] font-mono tabular-nums ${mutedText}`}>
                      {cd.is24HourLock
                        ? `3 attempts reached · Resend available in ${formatCooldownTimer(cd.remainingMs)} (24h limit)`
                        : `Resend available in ${formatCooldownTimer(cd.remainingMs)} (Attempt ${cd.attemptsUsed}/3)`}
                    </p>
                  )}
                </div>
              </div>
            </form>
          );
        })()}

        {/* STEP 5: ADD PROFILE PICTURE (PERSISTED TO INDEXEDDB) */}
        {signupStep === 5 && (
          <div className="flex flex-col flex-1">
            <h2 className="text-[22px] font-bold tracking-tight">Add a profile picture</h2>
            <p className={`text-[13px] mt-1.5 leading-snug ${mutedText}`}>
              Add a profile picture so your friends know it&apos;s you. Everyone will be able to see your picture.
            </p>

            <div className="flex flex-col items-center justify-center my-8">
              <div className="relative">
                <div
                  className={`w-36 h-36 rounded-full overflow-hidden border-4 flex items-center justify-center shadow-md ${
                    isDark ? 'border-[#3A3B3C] bg-[#242526]' : 'border-white bg-[#E4E6EB]'
                  }`}
                >
                  {pendingAvatarPreview ? (
                    <img
                      src={pendingAvatarPreview}
                      alt="Selected profile picture"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <DefaultSilhouetteAvatar sizeClass="w-36 h-36" isDark={isDark} />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  aria-label="Choose profile picture"
                  className="absolute bottom-1 right-1 w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center border-2 border-white dark:border-[#18191A] shadow-md cursor-pointer active:scale-95 transition"
                >
                  <Camera className="w-5 h-5" />
                </button>
              </div>

              <input
                ref={avatarInputRef}
                id="fb_signup_avatar_input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleSelectStep5Avatar(e.target.files?.[0])}
              />

              <p className="mt-4 text-[16px] font-bold">
                {`${suFirstName} ${suLastName}`.trim() || activeAccount?.fullName}
              </p>
            </div>

            <div className="mt-auto space-y-2.5">
              {pendingAvatarPreview ? (
                <button
                  id="fb_signup_avatar_done"
                  type="button"
                  disabled={isSavingAvatar}
                  onClick={() => void finalizeStep5ProfilePicture(false)}
                  className="w-full min-h-[46px] rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {isSavingAvatar ? 'Saving photo…' : 'Done'}
                </button>
              ) : (
                <button
                  id="fb_signup_avatar_add"
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="w-full min-h-[46px] rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[15px] transition active:scale-[0.99] cursor-pointer"
                >
                  Add picture
                </button>
              )}

              <button
                id="fb_signup_avatar_skip"
                type="button"
                disabled={isSavingAvatar}
                onClick={() => void finalizeStep5ProfilePicture(true)}
                className={`w-full min-h-[46px] rounded-full border font-semibold text-[14.5px] transition cursor-pointer ${
                  isDark
                    ? 'border-[#3E4042] text-zinc-200 hover:bg-white/5'
                    : 'border-[#CCD0D5] text-[#050505] hover:bg-black/5'
                }`}
              >
                Skip
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER: ACCOUNT DISABLED LOCK SCREEN (Facebook Ban Policy)
  // =========================================================================
  if (activeAccount.disabled) {
    const deadlineTs = activeAccount.appealDeadline || getSimulatedTime() + 180 * 24 * 3600 * 1000;
    const daysLeft = Math.max(0, Math.ceil((deadlineTs - getSimulatedTime()) / (24 * 3600 * 1000)));
    const deadlineFormatted = new Date(deadlineTs).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });

    return (
      <div
        id="facebook_account_disabled_screen"
        className={`flex flex-col h-full pt-12 px-5 pb-6 overflow-y-auto select-none ${surfaceBg}`}
      >
        <div className="flex items-center justify-between mb-6">
          <span className="text-[22px] font-extrabold text-[#1877F2]">facebook</span>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs font-semibold text-[#1877F2] cursor-pointer"
          >
            Log out
          </button>
        </div>

        <div className={`rounded-2xl border p-5 space-y-4 ${hairline} ${cardBg}`}>
          <div className="w-14 h-14 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-[20px] font-extrabold leading-tight">
              We disabled your account
            </h1>
            <p className={`text-[13px] mt-2 leading-relaxed ${mutedText}`}>
              Hi {activeAccount.fullName}, your Facebook account has been disabled because it did not follow our Community Standards or Terms of Service.
            </p>
          </div>

          <div
            className={`p-3 rounded-xl text-[12px] space-y-1 ${
              isDark ? 'bg-[#18191A]' : 'bg-[#F0F2F5]'
            }`}
          >
            <p className="font-bold">
              {daysLeft} days left to disagree (until {deadlineFormatted})
            </p>
            <p className={mutedText}>
              Reason: {activeAccount.disableReason || 'Community Standards automated review'}
            </p>
            <p className={mutedText}>
              A notice has been sent to {activeAccount.email || getSimulatorGmailAddress()}.
            </p>
          </div>

          {activeAccount.appealSubmitted ? (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-[12.5px] font-semibold">
              Review requested. We are reviewing your account and will email you when a decision is made.
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                const updated = updateFacebookAccount(activeAccount.id, (acc) => ({
                  ...acc,
                  appealSubmitted: true,
                }));
                if (updated) setActiveAccount(updated);
                showToast('Review request submitted to Meta Support.');
              }}
              className="w-full min-h-[44px] rounded-xl bg-[#1877F2] text-white font-semibold text-[14px] cursor-pointer"
            >
              Request a Review
            </button>
          )}

          {setActiveApp && (
            <button
              type="button"
              onClick={() => setActiveApp('mail')}
              className={`w-full min-h-[42px] rounded-xl border font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer ${hairline}`}
            >
              <Mail className="w-4 h-4 text-[#EA4335]" />
              Open Gmail Notice
            </button>
          )}

          <button
            id="fb_disabled_delete_account_btn"
            type="button"
            onClick={() => setDeleteAccountModalOpen(true)}
            className="w-full min-h-[42px] rounded-xl border border-rose-500/45 bg-rose-500/10 text-rose-500 font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer transition active:scale-[0.99]"
          >
            <Trash2 className="w-4 h-4" />
            Delete Account
          </button>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className={`w-full min-h-[44px] mt-auto rounded-xl font-semibold text-[14px] cursor-pointer ${
            isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
          }`}
        >
          Switch or create another account
        </button>

        {/* Delete Account Confirmation & 3s Loading Overlay */}
        {deleteAccountModalOpen && (
          <div className="absolute inset-0 z-[80] bg-black/75 backdrop-blur-xs flex items-center justify-center p-5">
            <div className={`w-full max-w-[320px] rounded-2xl p-5 border shadow-2xl space-y-4 ${cardBg} ${hairline}`}>
              {isDeletingAccount ? (
                <div className="py-6 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-10 h-10 rounded-full border-[3px] border-rose-500/25 border-t-rose-500 animate-spin" />
                  <p className="text-[15px] font-bold">Deleting account...</p>
                  <p className={`text-[12px] ${mutedText}`}>
                    Removing credentials and data from this iPhone
                  </p>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <h3 className="text-[17px] font-extrabold text-rose-500">Are you sure?</h3>
                    <p className={`text-[13px] leading-relaxed ${mutedText}`}>
                      Deleting <strong>{activeAccount.fullName}</strong> will permanently erase this account from this iPhone. Its email and password can never be used to log in again.
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDeleteAccountModalOpen(false)}
                      className={`flex-1 min-h-[42px] rounded-xl font-semibold text-[13.5px] cursor-pointer ${
                        isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmDeleteAccount}
                      className="flex-1 min-h-[42px] rounded-xl bg-rose-600 text-white font-semibold text-[13.5px] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // RENDER: MAIN FACEBOOK APP SHELL (HOME, VIDEO, FRIENDS, NOTIFICATIONS, MENU)
  // =========================================================================

  const unreadNotifCount = inAppNotifications.filter((n) => n.unread).length;
  const activeViewingPage = viewingPageId
    ? activeAccount.pages.find((p) => p.id === viewingPageId) || null
    : null;

  return (
    <div
      id="facebook_main_app"
      className={`relative flex flex-col h-full pt-11 select-none overflow-hidden ${surfaceBg}`}
    >
      {/* TOP BAR (3-Line Menu, Facebook Logo, Create +, Search, Messenger) */}
      <header
        className={`shrink-0 px-3.5 py-2 flex items-center justify-between border-b ${hairline} ${cardBg}`}
      >
        {!searchOpen ? (
          <>
            <div className="flex items-center gap-2">
              <button
                id="fb_top_menu_btn"
                type="button"
                onClick={() => setActiveTab('menu')}
                aria-label="Open menu"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                  activeTab === 'menu'
                    ? 'bg-[#1877F2]/15 text-[#1877F2]'
                    : isDark
                      ? 'hover:bg-[#3A3B3C] text-white'
                      : 'hover:bg-[#F0F2F5] text-[#050505]'
                }`}
              >
                <Menu className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('home');
                  handleRefreshFeed();
                }}
                className="text-[24px] font-extrabold tracking-tight text-[#1877F2] leading-none cursor-pointer active:opacity-80"
              >
                facebook
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                id="fb_top_create_btn"
                type="button"
                onClick={() => setComposerOpen(true)}
                aria-label="Create post"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                  isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#F0F2F5] text-[#050505]'
                }`}
              >
                <PlusSquare className="w-[19px] h-[19px]" />
              </button>

              <button
                id="fb_top_search_btn"
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search Facebook"
                className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                  isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#F0F2F5] text-[#050505]'
                }`}
              >
                <Search className="w-[19px] h-[19px]" />
              </button>

              <button
                id="fb_top_messenger_btn"
                type="button"
                onClick={() => openMessengerWithPeer(null)}
                aria-label="Messenger"
                className={`relative w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                  isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#F0F2F5] text-[#050505]'
                }`}
              >
                <MessengerIcon className="w-[19px] h-[19px]" />
                {unreadMessengerCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E41E3F] text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadMessengerCount}
                  </span>
                )}
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center gap-2 w-full">
            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchQuery('');
              }}
              aria-label="Close search"
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <input
              id="fb_search_input"
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search posts in ${regionInfo.country}…`}
              className={`flex-1 min-h-[38px] px-3.5 rounded-full border text-[13.5px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="w-8 h-8 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </header>

      {/* MAIN SCROLLABLE CONTENT */}
      <div
        ref={feedScrollRef}
        onTouchStart={activeTab === 'home' ? handleFeedTouchStart : undefined}
        onTouchMove={activeTab === 'home' ? handleFeedTouchMove : undefined}
        onTouchEnd={activeTab === 'home' ? handleFeedTouchEnd : undefined}
        className={`flex-1 min-h-0 overflow-y-auto ${gutterBg}`}
      >
        {/* Pull-to-refresh visual indicator */}
        {(pullDistance > 8 || isRefreshing) && activeTab === 'home' && (
          <div
            className="flex items-center justify-center gap-2 text-[12px] font-medium text-[#1877F2] overflow-hidden transition-all"
            style={{ height: isRefreshing ? 40 : pullDistance }}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Loading fresh feed…' : pullDistance >= 52 ? 'Release to refresh' : 'Pull to refresh'}</span>
          </div>
        )}

        {/* =============================================================== */}
        {/* HOME & VIDEO FEED TABS                                          */}
        {/* =============================================================== */}
        {(activeTab === 'home' || activeTab === 'video') && (
          <div>
            {/* "What's on your mind?" Composer Bar (Home Tab Only) */}
            {activeTab === 'home' && (
              <>
                <div className={`${cardBg} px-3.5 py-2.5 flex items-center gap-2.5 border-b ${hairline}`}>
                  <button
                    type="button"
                    onClick={() => {
                      if (activePage) {
                        setViewingPageId(activePage.id);
                      } else {
                        setOwnProfileOpen(true);
                      }
                    }}
                    aria-label="Open active profile"
                    className="shrink-0 cursor-pointer"
                  >
                    {activePage ? (
                      activePageAvatarUrl ? (
                        <img
                          src={activePageAvatarUrl}
                          alt={activePage.name}
                          className="w-10 h-10 rounded-full object-cover border border-black/10"
                        />
                      ) : (
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center font-black text-[17px] text-[#A16D1A]"
                          style={{ background: '#F7D78C' }}
                        >
                          {(activePage.name[0] || 'P').toUpperCase()}
                        </div>
                      )
                    ) : userAvatarUrl ? (
                      <img
                        src={userAvatarUrl}
                        alt={activeAccount.fullName}
                        className="w-10 h-10 rounded-full object-cover border border-black/10"
                      />
                    ) : (
                      <DefaultSilhouetteAvatar sizeClass="w-10 h-10" isDark={isDark} />
                    )}
                  </button>

                  <button
                    id="fb_whats_on_your_mind_btn"
                    type="button"
                    onClick={() => setComposerOpen(true)}
                    className={`flex-1 min-h-[40px] px-4 rounded-full border text-left text-[14px] transition cursor-pointer ${
                      isDark
                        ? 'border-[#3E4042] bg-[#242526] text-[#E4E6EB] hover:bg-[#3A3B3C]'
                        : 'border-[#CCD0D5] bg-white text-[#050505] hover:bg-[#F0F2F5]'
                    }`}
                  >
                    What&apos;s on your mind?
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setComposerOpen(true);
                      setTimeout(() => composerPhotoInputRef.current?.click(), 80);
                    }}
                    aria-label="Add photo post"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#45BD62] hover:bg-black/5 dark:hover:bg-white/5 shrink-0 cursor-pointer"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>
                </div>

                {/* Horizontal Stories Strip */}
                <div className={`${cardBg} py-2.5 px-3 flex gap-2 overflow-x-auto scrollbar-none mb-2`}>
                  {/* Create Story Card */}
                  <button
                    type="button"
                    onClick={() => setComposerOpen(true)}
                    className={`w-[100px] h-[168px] rounded-xl overflow-hidden shrink-0 border flex flex-col relative cursor-pointer ${
                      isDark ? 'border-[#3E4042] bg-[#242526]' : 'border-[#DADDE1] bg-white'
                    }`}
                  >
                    <div className="h-[112px] w-full overflow-hidden bg-[#D8DADF] dark:bg-zinc-700 flex items-center justify-center">
                      {userAvatarUrl ? (
                        <img
                          src={userAvatarUrl}
                          alt={activeAccount.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <DefaultSilhouetteAvatar sizeClass="w-24 h-24" isDark={isDark} />
                      )}
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#1877F2] text-white border-[3px] border-white dark:border-[#242526] flex items-center justify-center absolute left-1/2 -translate-x-1/2 top-[96px]">
                      <span className="text-lg font-bold leading-none">+</span>
                    </div>
                    <div className="flex-1 flex items-end justify-center pb-2 px-1">
                      <span className="text-[11.5px] font-semibold leading-tight text-center">
                        Create story
                      </span>
                    </div>
                  </button>

                  {/* Suggested / Followed Stories */}
                  {stories.map((story) => (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => setActiveStoryPreview(story)}
                      className="w-[100px] h-[168px] rounded-xl overflow-hidden shrink-0 relative text-left cursor-pointer active:scale-[0.98] transition-transform"
                      style={{ background: story.bgGradient }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/20" />
                      <div className="absolute top-2.5 left-2.5">
                        <CreatorAvatar
                          src={story.avatarUrl}
                          name={story.name}
                          bgGradient={story.avatarBg}
                          sizeClass="w-8 h-8"
                          hasStoryRing
                        />
                      </div>
                      <div className="absolute inset-x-2 bottom-2 text-white">
                        <p className="text-[11px] font-bold leading-tight line-clamp-2">
                          {story.name}
                        </p>
                        <p className="text-[9.5px] text-white/75 mt-0.5 truncate">
                          {followedCreatorIdSet.has(story.creatorId) ? 'Following' : 'Suggested'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {/* Video Tab Header */}
            {activeTab === 'video' && (
              <div className={`${cardBg} px-4 py-3 mb-2 border-b ${hairline} flex items-center justify-between`}>
                <div>
                  <h2 className="text-[18px] font-bold">Video &amp; Reels</h2>
                  <p className={`text-[12px] ${mutedText}`}>Trending clips in {regionInfo.country}</p>
                </div>
                <button
                  type="button"
                  onClick={handleRefreshFeed}
                  className="text-[12.5px] font-semibold text-[#1877F2] flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
            )}

            {/* User's Own Published Posts (Home Tab) */}
            {activeTab === 'home' &&
              userPosts.map((upost) => {
                const isPagePost = Boolean(upost.pageId);
                return (
                <article key={upost.id} className={`${cardBg} mb-2`}>
                  <div className="px-3.5 pt-3 pb-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        if (upost.pageId) {
                          setViewingPageId(upost.pageId);
                        } else {
                          setOwnProfileOpen(true);
                        }
                      }}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                    >
                      {isPagePost ? (
                        activePage?.id === upost.pageId && activePageAvatarUrl ? (
                          <img
                            src={activePageAvatarUrl}
                            alt={upost.authorName}
                            className="w-10 h-10 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center font-black text-[17px] text-[#A16D1A] shrink-0"
                            style={{ background: '#F7D78C' }}
                          >
                            {(upost.authorName[0] || 'P').toUpperCase()}
                          </div>
                        )
                      ) : userAvatarUrl ? (
                        <img
                          src={userAvatarUrl}
                          alt={upost.authorName}
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <DefaultSilhouetteAvatar sizeClass="w-10 h-10" isDark={isDark} />
                      )}
                      <div className="min-w-0">
                        <p className="text-[14px] font-bold leading-tight truncate">
                          {upost.authorName}
                        </p>
                        <div className={`flex items-center gap-1 text-[11.5px] mt-0.5 ${mutedText}`}>
                          <span>{isPagePost ? 'Page post' : 'Just now'}</span>
                          <span aria-hidden="true">·</span>
                          <Globe className="w-3 h-3" />
                        </div>
                      </div>
                    </button>
                  </div>

                  {upost.bgGradient ? (
                    <div
                      className="w-full min-h-[220px] px-6 py-8 flex items-center justify-center text-center text-white font-bold text-[20px] leading-snug"
                      style={{ background: upost.bgGradient }}
                    >
                      {upost.text}
                    </div>
                  ) : (
                    <>
                      {upost.text && (
                        <p className="px-3.5 pb-2.5 text-[14.5px] leading-relaxed whitespace-pre-line">
                          {upost.text}
                        </p>
                      )}
                      {getPostMediaKeys(upost).length > 0 && (
                        <FbMultiPhotoGrid
                          mediaKeys={getPostMediaKeys(upost)}
                          source="post"
                          variant="post"
                        />
                      )}
                      {upost.musicTrack && (
                        <div className="mx-3.5 mb-2.5 p-3 rounded-2xl bg-gradient-to-r from-[#1877F2] via-indigo-600 to-purple-700 text-white flex items-center justify-between gap-3 shadow-sm">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${upost.musicTrack.coverGradient} flex items-center justify-center shrink-0 shadow`}
                            >
                              <Music className="w-5 h-5 text-white" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13.5px] font-bold truncate">{upost.musicTrack.title}</p>
                              <p className="text-[11.5px] text-white/80 truncate">{upost.musicTrack.artist}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPlayingPostMusicId((cur) => (cur === upost.id ? null : upost.id))
                            }
                            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 cursor-pointer"
                            aria-label="Play music preview"
                          >
                            {playingPostMusicId === upost.id ? (
                              <Pause className="w-4 h-4 fill-white" />
                            ) : (
                              <Play className="w-4 h-4 fill-white ml-0.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  )}

                  <div className={`px-3.5 py-2 flex items-center justify-between text-[12px] ${mutedText}`}>
                    <div className="flex items-center gap-1.5">
                      <ReactionBadges types={['like']} />
                      <span className="tabular-nums">{upost.likes}</span>
                    </div>
                    <span>{upost.shares > 0 ? `${upost.shares} shares` : ''}</span>
                  </div>

                  <div className={`mx-3.5 border-t ${hairline} grid grid-cols-3`}>
                    <button
                      type="button"
                      onClick={() => {
                        const nextLiked = !upost.likedByMe;
                        setUserPosts((prev) =>
                          prev.map((p) =>
                            p.id === upost.id
                              ? { ...p, likedByMe: nextLiked, likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)) }
                              : p
                          )
                        );
                        updateFacebookUserPost(upost.id, (p) => ({
                          ...p,
                          likedByMe: nextLiked,
                          likes: Math.max(0, p.likes + (nextLiked ? 1 : -1)),
                        }));
                      }}
                      className={`min-h-[42px] flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer ${
                        upost.likedByMe ? 'text-[#1877F2]' : mutedText
                      }`}
                    >
                      <ThumbsUp className={`w-[17px] h-[17px] ${upost.likedByMe ? 'fill-[#1877F2]' : ''}`} />
                      <span>Like</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => showToast('Comments open for friends.')}
                      className={`min-h-[42px] flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer ${mutedText}`}
                    >
                      <MessageCircle className="w-[17px] h-[17px]" />
                      <span>Comment</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserPosts((prev) =>
                          prev.map((p) => (p.id === upost.id ? { ...p, shares: p.shares + 1 } : p))
                        );
                        showToast('Post link copied.');
                      }}
                      className={`min-h-[42px] flex items-center justify-center gap-1.5 text-[13px] font-semibold cursor-pointer ${mutedText}`}
                    >
                      <Share2 className="w-[17px] h-[17px]" />
                      <span>Share</span>
                    </button>
                  </div>
                </article>
                );
              })}

            {/* Cloud-Connected Purely Business Sponsored Ads (shown slowly proportional to budget) */}
            {activeTab === 'home' &&
              cloudAds
                .filter((ad) => ad.advertiserAccountId !== activeAccount?.id)
                .slice(0, visibleCloudAdCount)
                .map((ad) => (
                  <article key={ad.cloudAdId} className={`${cardBg} mb-2`}>
                    <div className="px-3.5 pt-3 pb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1877F2] to-sky-500 text-white font-black text-[15px] flex items-center justify-center shrink-0">
                          {(ad.advertiserName[0] || 'B').toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold leading-tight truncate">{ad.advertiserName}</p>
                          <div className={`flex items-center gap-1 text-[11px] mt-0.5 ${mutedText}`}>
                            <span>Sponsored</span>
                            <span aria-hidden="true">·</span>
                            <Globe className="w-3 h-3" />
                          </div>
                        </div>
                      </div>
                    </div>
                    <p className="px-3.5 pb-2.5 text-[14.5px] leading-relaxed whitespace-pre-line">
                      {ad.postText}
                    </p>
                    <div className={`px-3.5 py-2.5 border-t ${hairline} flex items-center justify-between gap-3 ${isDark ? 'bg-white/5' : 'bg-slate-50'}`}>
                      <div className="min-w-0">
                        <p className={`text-[10.5px] ${mutedText}`}>Messenger</p>
                        <p className="text-[12.5px] font-bold truncate">Chat with {ad.advertiserName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCloudAdChat(ad);
                          setActiveCloudThread(null);
                          setCloudChatInput('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-[12px] font-bold shrink-0 cursor-pointer"
                      >
                        Send message
                      </button>
                    </div>
                  </article>
                ))}

            {/* Procedural 1,200+ Unique Posts Feed (Batched 20 at a time) */}
            {visibleFeedPosts.map((post) => {
              const isFollowing = followedCreatorIdSet.has(post.creatorId);
              const isLiked = Boolean(likedPostIds[post.id]);
              const displayLikes = post.reactionsCount + (isLiked ? 1 : 0);
              const extraComments = (customCommentsByPost[post.id] || []).length;
              const displayComments = post.commentsCount + extraComments;
              const displayShares = post.sharesCount + (sharedPostIncrements[post.id] || 0);
              const isExpanded = Boolean(expandedCaptions[post.id]);
              const isMuted = mutedReels[post.id] !== false;

              return (
                <article
                  key={post.id}
                  id={post.id}
                  className={`${cardBg} mb-2`}
                >
                  {/* Post Header (Clicking avatar or author name opens Creator Profile View) */}
                  <div className="px-3.5 pt-3 pb-2 flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          openCreatorProfile({
                            creatorId: post.creatorId,
                            name: post.authorName,
                            avatarUrl: post.avatarUrl,
                            avatarBg: post.avatarBg,
                            verified: post.verified,
                            category: post.category,
                            location: post.region,
                          })
                        }
                        className="shrink-0 cursor-pointer"
                      >
                        <CreatorAvatar
                          src={post.avatarUrl}
                          name={post.authorName}
                          bgGradient={post.avatarBg}
                          sizeClass="w-10 h-10"
                          hasStoryRing={post.hasStoryRing}
                        />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center flex-wrap gap-x-1 leading-snug">
                          <button
                            type="button"
                            onClick={() =>
                              openCreatorProfile({
                                creatorId: post.creatorId,
                                name: post.authorName,
                                avatarUrl: post.avatarUrl,
                                avatarBg: post.avatarBg,
                                verified: post.verified,
                                category: post.category,
                                location: post.region,
                              })
                            }
                            className="text-[14px] font-bold truncate max-w-[165px] hover:underline cursor-pointer text-left"
                          >
                            {post.authorName}
                          </button>
                          {post.verified && <FacebookVerifiedBadge className="w-[14px] h-[14px]" />}
                          <span className={`text-[13px] ${mutedText}`} aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleFollowToggle({
                                creatorId: post.creatorId,
                                name: post.authorName,
                                avatarUrl: post.avatarUrl,
                                verified: post.verified,
                                category: post.category,
                                region: post.region,
                              })
                            }
                            className={`text-[13.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                              isFollowing ? mutedText : 'text-[#1877F2]'
                            }`}
                          >
                            {isFollowing ? 'Following' : 'Follow'}
                          </button>
                        </div>

                        <div className={`flex items-center gap-1 text-[11.5px] mt-0.5 ${mutedText}`}>
                          <span>{isFollowing ? post.category : post.subtitleLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.timeLabel}</span>
                          <span aria-hidden="true">·</span>
                          <Globe className="w-3 h-3 shrink-0" />
                        </div>
                      </div>
                    </div>

                    <div className={`flex items-center gap-0.5 shrink-0 ${mutedText}`}>
                      <button
                        type="button"
                        onClick={() =>
                          handleFollowToggle({
                            creatorId: post.creatorId,
                            name: post.authorName,
                            avatarUrl: post.avatarUrl,
                            verified: post.verified,
                            category: post.category,
                            region: post.region,
                          })
                        }
                        aria-label="Post options"
                        className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <MoreHorizontal className="w-[18px] h-[18px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setHiddenPostIds((prev) => ({ ...prev, [post.id]: true }))
                        }
                        aria-label="Hide post"
                        className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                      >
                        <X className="w-[18px] h-[18px]" />
                      </button>
                    </div>
                  </div>

                  {/* Post Content Body */}
                  {post.visual?.kind === 'status-gradient' ? (
                    <div
                      className="w-full min-h-[236px] px-6 py-8 flex items-center justify-center text-center text-white font-bold text-[19px] leading-snug tracking-tight"
                      style={{ background: post.visual.gradient }}
                    >
                      <span>{post.visual.headline}</span>
                    </div>
                  ) : (
                    <>
                      <div className="px-3.5 pb-2.5 text-[14.5px] leading-[1.45] whitespace-pre-line">
                        {isExpanded || !post.hasMoreText ? post.fullCaption || post.caption : post.caption}
                        {post.hasMoreText && !isExpanded && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCaptions((prev) => ({ ...prev, [post.id]: true }))
                            }
                            className={`ml-1 font-semibold cursor-pointer ${mutedText}`}
                          >
                            more
                          </button>
                        )}
                      </div>

                      {/* Editorial Visual Card */}
                      {post.visual?.kind === 'editorial-photo' && (
                        <div
                          className="w-full h-[250px] relative overflow-hidden flex flex-col justify-between p-5 text-white"
                          style={{ background: post.visual.gradient }}
                        >
                          <div
                            className="absolute -right-12 -top-12 w-48 h-48 rounded-full opacity-25 blur-2xl"
                            style={{ background: post.visual.accentColor }}
                          />
                          <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold text-white/80">
                            <span>{post.visual.badgeText}</span>
                            <span>{post.region}</span>
                          </div>
                          <div className="relative z-10">
                            <p
                              className="text-[22px] font-extrabold tracking-tight leading-tight"
                              style={{ color: '#FFFFFF' }}
                            >
                              {post.visual.headline}
                            </p>
                            <p className="text-[13px] text-white/85 mt-1.5 leading-snug line-clamp-2">
                              {post.visual.subline}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* 2-Panel / Multi-Panel Split Collage Card (inspired by screenshots 7 & 8) */}
                      {post.visual?.kind === 'split-collage' && (
                        <div className="grid grid-cols-2 gap-0.5 bg-black/10">
                          <div
                            className="h-[220px] p-4 flex flex-col justify-between text-white relative overflow-hidden"
                            style={{ background: post.visual.gradient }}
                          >
                            <span className="text-[10.5px] font-semibold text-white/75">
                              {post.visual.badgeText}
                            </span>
                            <p className="text-[16px] font-extrabold leading-tight">
                              {post.visual.headline}
                            </p>
                          </div>
                          <div
                            className="h-[220px] p-4 flex flex-col justify-end text-white relative overflow-hidden"
                            style={{
                              background: post.visual.gradient,
                              filter: 'brightness(1.12) contrast(1.05)',
                            }}
                          >
                            <p className="text-[12.5px] font-semibold text-white/90">
                              {post.visual.subline}
                            </p>
                            {post.visual.extraCount && post.visual.extraCount > 0 && (
                              <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                <span className="text-[28px] font-bold text-white tabular-nums">
                                  +{post.visual.extraCount}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Reel / Video Preview Card (inspired by screenshots 4, 5, 6) */}
                      {post.visual?.kind === 'reel-preview' && (
                        <div
                          className="w-full h-[290px] relative overflow-hidden flex flex-col justify-between p-4 text-white"
                          style={{ background: post.visual.gradient }}
                        >
                          <div className="flex items-center justify-between relative z-10">
                            <span className="text-[11px] font-semibold text-white/85">
                              Reels · {post.visual.durationLabel}
                            </span>
                            <span className="text-[11px] text-white/80 tabular-nums">
                              {formatFacebookCount(post.viewsCount || 12400)} views
                            </span>
                          </div>

                          <div className="relative z-10 flex flex-col items-center justify-center text-center px-4">
                            <button
                              type="button"
                              onClick={() => showToast(`Playing clip from ${post.authorName}`)}
                              aria-label="Play video"
                              className="w-14 h-14 rounded-full bg-black/45 border border-white/30 flex items-center justify-center mb-3 active:scale-95 transition cursor-pointer"
                            >
                              <Play className="w-6 h-6 text-white fill-white ml-0.5" />
                            </button>
                            <p className="text-[17px] font-extrabold tracking-tight leading-snug">
                              {post.visual.headline}
                            </p>
                            <p className="text-[12px] text-white/80 mt-1">
                              {post.visual.subline}
                            </p>
                          </div>

                          <div className="flex items-center justify-end relative z-10">
                            <button
                              type="button"
                              onClick={() =>
                                setMutedReels((prev) => ({ ...prev, [post.id]: !isMuted }))
                              }
                              aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                              className="w-8 h-8 rounded-full bg-black/45 flex items-center justify-center text-white cursor-pointer"
                            >
                              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* Engagement Counts Row */}
                  <div className={`px-3.5 py-2 flex items-center justify-between text-[12px] ${mutedText}`}>
                    <div className="flex items-center gap-1.5">
                      <ReactionBadges types={post.reactionTypes} />
                      <span className="tabular-nums">{formatFacebookCount(displayLikes)}</span>
                    </div>
                    <div className="flex items-center gap-2.5 tabular-nums">
                      <button
                        type="button"
                        onClick={() => setActiveCommentPost(post)}
                        className="hover:underline cursor-pointer"
                      >
                        {formatFacebookCount(displayComments)} comments
                      </button>
                      <span>{formatFacebookCount(displayShares)} shares</span>
                      {post.viewsCount ? (
                        <span>{formatFacebookCount(post.viewsCount)} views</span>
                      ) : null}
                    </div>
                  </div>

                  {/* Action Buttons Bar (Like / Comment / Share) */}
                  <div className={`mx-3.5 border-t ${hairline} grid grid-cols-3`}>
                    <button
                      type="button"
                      onClick={() =>
                        setLikedPostIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      className={`min-h-[42px] flex items-center justify-center gap-1.5 text-[13px] font-semibold transition cursor-pointer ${
                        isLiked ? 'text-[#1877F2]' : mutedText
                      }`}
                    >
                      <ThumbsUp className={`w-[17px] h-[17px] ${isLiked ? 'fill-[#1877F2]' : ''}`} />
                      <span>Like</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveCommentPost(post)}
                      className={`min-h-[42px] flex items-center justify-center gap-1.5 text-[13px] font-semibold transition cursor-pointer ${mutedText}`}
                    >
                      <MessageCircle className="w-[17px] h-[17px]" />
                      <span>Comment</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSharedPostIncrements((prev) => ({
                          ...prev,
                          [post.id]: (prev[post.id] || 0) + 1,
                        }));
                        showToast(`Shared ${post.authorName}'s post.`);
                      }}
                      className={`min-h-[42px] flex items-center justify-center gap-1.5 text-[13px] font-semibold transition cursor-pointer ${mutedText}`}
                    >
                      <Share2 className="w-[17px] h-[17px]" />
                      <span>Share</span>
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Infinite Scroll Batch Sentinel */}
            {feedSession && loadedCount < feedSession.totalPosts && (
              <div
                ref={loadMoreSentinelRef}
                className="py-5 px-4 flex flex-col items-center justify-center gap-2"
              >
                <button
                  type="button"
                  onClick={loadNextBatch}
                  className={`px-4 py-2 rounded-full text-[12.5px] font-semibold border cursor-pointer ${
                    isDark
                      ? 'bg-[#242526] border-[#3E4042] text-zinc-200'
                      : 'bg-white border-[#CCD0D5] text-[#050505]'
                  }`}
                >
                  Load more posts ({loadedCount} / {feedSession.totalPosts})
                </button>
              </div>
            )}

            {visibleFeedPosts.length === 0 && (
              <div className={`${cardBg} p-8 text-center`}>
                <p className="text-[14px] font-semibold">No matching posts found</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    handleRefreshFeed();
                  }}
                  className="mt-3 px-4 py-2 rounded-full bg-[#1877F2] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Refresh feed
                </button>
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* FRIENDS TAB (2,400+ LOCATION-WEIGHTED FRIENDS: 80% LOCAL / 20% INTL) */}
        {/* =============================================================== */}
        {activeTab === 'friends' && (
          <div className={`${cardBg} min-h-full p-4 space-y-4`}>
            <div className="flex items-center justify-between">
              <h2 className="text-[22px] font-extrabold tracking-tight">Friends</h2>
              <span className={`text-[11px] font-semibold ${mutedText}`}>
                {regionInfo.country} (80% local)
              </span>
            </div>

            {/* Pills Row matching Screenshot 9 */}
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5">
              {(
                [
                  { id: 'suggestions' as const, label: 'Suggestions' },
                  { id: 'requests' as const, label: `Sent (${activeAccount.friendRequests.length})` },
                  { id: 'friends' as const, label: `Your friends (${activeAccount.friends.length})` },
                  { id: 'following' as const, label: `Following (${activeAccount.followedCreators.length})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFriendsSubTab(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition ${
                    friendsSubTab === pill.id
                      ? 'bg-[#E7F3FF] text-[#1877F2] dark:bg-[#263951] dark:text-[#4599FF]'
                      : isDark
                        ? 'bg-[#3A3B3C] text-[#E4E6EB]'
                        : 'bg-[#E4E6EB] text-[#050505]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* SUGGESTIONS: PEOPLE YOU MAY KNOW (Matching Screenshot 9 row layout) */}
            {friendsSubTab === 'suggestions' && (
              <div className="space-y-3">
                <h3 className="text-[16px] font-bold">People you may know</h3>
                <div className="space-y-3.5">
                  {suggestedFriends
                    .filter((p) => !removedFriendIds[p.creatorId] && !friendIdSet.has(p.creatorId))
                    .map((person) => {
                      const isPending = pendingRequestIdSet.has(person.creatorId);
                      return (
                        <div key={person.creatorId} className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              openCreatorProfile({
                                creatorId: person.creatorId,
                                name: person.name,
                                avatarUrl: person.avatarUrl,
                                avatarBg: person.avatarBg,
                                verified: person.verified,
                                category: person.category,
                                location: person.location,
                              })
                            }
                            className="shrink-0 cursor-pointer"
                          >
                            <CreatorAvatar
                              src={person.avatarUrl}
                              name={person.name}
                              bgGradient={person.avatarBg}
                              sizeClass="w-[74px] h-[74px]"
                            />
                          </button>

                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                openCreatorProfile({
                                  creatorId: person.creatorId,
                                  name: person.name,
                                  avatarUrl: person.avatarUrl,
                                  avatarBg: person.avatarBg,
                                  verified: person.verified,
                                  category: person.category,
                                  location: person.location,
                                })
                              }
                              className="text-[15px] font-bold leading-tight truncate block text-left hover:underline cursor-pointer"
                            >
                              {person.name}
                            </button>
                            <p className={`text-[12px] mt-0.5 truncate ${mutedText}`}>
                              {isPending
                                ? 'Request sent'
                                : person.mutualCount > 0
                                  ? `${person.mutualCount} mutual friends · ${person.location}`
                                  : person.location}
                            </p>

                            <div className="flex items-center gap-2 mt-2">
                              {isPending ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleCancelFriendReq(person.creatorId, person.name)}
                                    className={`flex-1 min-h-[34px] rounded-lg text-[13px] font-semibold cursor-pointer ${
                                      isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
                                    }`}
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openMessengerWithPeer({
                                        peerId: person.creatorId,
                                        peerName: person.name,
                                        peerAvatarUrl: person.avatarUrl,
                                        peerAvatarBg: person.avatarBg,
                                        peerVerified: person.verified,
                                        peerSubtitle: person.location,
                                      })
                                    }
                                    className="px-3 min-h-[34px] rounded-lg bg-[#1877F2]/15 text-[#1877F2] text-[12.5px] font-semibold cursor-pointer"
                                  >
                                    Message
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSendFriendReq({
                                        personId: person.creatorId,
                                        name: person.name,
                                        avatarUrl: person.avatarUrl,
                                        avatarBg: person.avatarBg,
                                        location: person.location,
                                        verified: person.verified,
                                        category: person.category,
                                        mutualCount: person.mutualCount,
                                      })
                                    }
                                    className="flex-1 min-h-[34px] rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-[13px] font-semibold cursor-pointer"
                                  >
                                    Add friend
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRemovedFriendIds((prev) => ({ ...prev, [person.creatorId]: true }))
                                    }
                                    className={`flex-1 min-h-[34px] rounded-lg text-[13px] font-semibold cursor-pointer ${
                                      isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
                                    }`}
                                  >
                                    Remove
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>

                {suggestedFriendsLoaded < 2400 && (
                  <button
                    type="button"
                    onClick={loadMoreSuggestedFriends}
                    className={`w-full min-h-[40px] rounded-xl font-semibold text-[13px] cursor-pointer ${
                      isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
                    }`}
                  >
                    See more people ({suggestedFriendsLoaded} / 2,400)
                  </button>
                )}
              </div>
            )}

            {/* SENT FRIEND REQUESTS */}
            {friendsSubTab === 'requests' && (
              <div className="space-y-3">
                <h3 className="text-[15px] font-bold">Sent friend requests</h3>
                <p className={`text-[12px] ${mutedText}`}>
                  Requests may be accepted within hours, weeks, months, or remain unanswered. You can message them anytime on Messenger.
                </p>
                {activeAccount.friendRequests.length === 0 ? (
                  <p className={`text-[13px] py-6 text-center ${mutedText}`}>No pending sent requests.</p>
                ) : (
                  activeAccount.friendRequests.map((req) => (
                    <div key={req.personId} className={`p-3 rounded-xl border flex items-center gap-3 ${hairline}`}>
                      <CreatorAvatar
                        src={req.avatarUrl}
                        name={req.name}
                        bgGradient={req.avatarBg}
                        sizeClass="w-14 h-14"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-bold truncate">{req.name}</p>
                        <p className={`text-[11.5px] truncate ${mutedText}`}>{req.location}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => handleCancelFriendReq(req.personId, req.name)}
                            className={`flex-1 min-h-[32px] rounded-lg text-[12px] font-semibold cursor-pointer ${
                              isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
                            }`}
                          >
                            Cancel request
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openMessengerWithPeer({
                                peerId: req.personId,
                                peerName: req.name,
                                peerAvatarUrl: req.avatarUrl,
                                peerAvatarBg: req.avatarBg,
                                peerVerified: req.verified,
                                peerSubtitle: req.location,
                              })
                            }
                            className="flex-1 min-h-[32px] rounded-lg bg-[#1877F2] text-white text-[12px] font-semibold cursor-pointer"
                          >
                            Message
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* YOUR ACCEPTED FRIENDS */}
            {friendsSubTab === 'friends' && (
              <div className="space-y-3">
                <h3 className="text-[15px] font-bold">Your friends ({activeAccount.friends.length})</h3>
                {activeAccount.friends.length === 0 ? (
                  <p className={`text-[13px] py-6 text-center ${mutedText}`}>
                    No accepted friends yet. Send friend requests in Suggestions!
                  </p>
                ) : (
                  activeAccount.friends.map((fr) => (
                    <div key={fr.personId} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${hairline}`}>
                      <button
                        type="button"
                        onClick={() =>
                          openCreatorProfile({
                            creatorId: fr.personId,
                            name: fr.name,
                            avatarUrl: fr.avatarUrl,
                            avatarBg: fr.avatarBg,
                            verified: fr.verified,
                            category: fr.category,
                            location: fr.location,
                          })
                        }
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <CreatorAvatar
                          src={fr.avatarUrl}
                          name={fr.name}
                          bgGradient={fr.avatarBg}
                          sizeClass="w-12 h-12"
                        />
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold truncate">{fr.name}</p>
                          <p className={`text-[11.5px] truncate ${mutedText}`}>{fr.location}</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openMessengerWithPeer({
                            peerId: fr.personId,
                            peerName: fr.name,
                            peerAvatarUrl: fr.avatarUrl,
                            peerAvatarBg: fr.avatarBg,
                            peerVerified: fr.verified,
                            peerSubtitle: `Friend · ${fr.location}`,
                          })
                        }
                        className="px-3.5 min-h-[34px] rounded-lg bg-[#1877F2] text-white text-[12.5px] font-semibold shrink-0 cursor-pointer"
                      >
                        Message
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* FOLLOWED CREATORS */}
            {friendsSubTab === 'following' && (
              <div className="space-y-2.5">
                <h3 className="text-[15px] font-bold">Following ({activeAccount.followedCreators.length})</h3>
                {activeAccount.followedCreators.length === 0 ? (
                  <div className={`p-4 rounded-xl border text-[13px] ${hairline} ${mutedText}`}>
                    You aren&apos;t following any creators yet. Tap <span className="text-[#1877F2] font-semibold">Follow</span> on any post.
                  </div>
                ) : (
                  activeAccount.followedCreators.map((fc) => (
                    <div
                      key={fc.creatorId}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${hairline}`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openCreatorProfile({
                            creatorId: fc.creatorId,
                            name: fc.name,
                            avatarUrl: fc.avatarUrl,
                            avatarBg: 'linear-gradient(135deg, #1877F2, #0C4A9E)',
                            verified: fc.verified,
                            category: fc.category,
                            location: fc.region,
                          })
                        }
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <CreatorAvatar
                          src={fc.avatarUrl}
                          name={fc.name}
                          bgGradient="linear-gradient(135deg, #1877F2, #0C4A9E)"
                          sizeClass="w-11 h-11"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="text-[13.5px] font-bold truncate">{fc.name}</p>
                            {fc.verified && <FacebookVerifiedBadge className="w-3.5 h-3.5" />}
                          </div>
                          <p className={`text-[11.5px] truncate ${mutedText}`}>
                            {fc.category} · {fc.region}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFollowToggle(fc)}
                        className={`px-3 min-h-[34px] rounded-lg text-[12px] font-semibold shrink-0 cursor-pointer ${
                          isDark ? 'bg-[#3A3B3C] text-zinc-200' : 'bg-[#E4E6EB] text-[#050505]'
                        }`}
                      >
                        Following
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* NOTIFICATIONS TAB                                               */}
        {/* =============================================================== */}
        {activeTab === 'notifications' && (
          <div className={`${cardBg} min-h-full p-4 space-y-3`}>
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold">Notifications</h2>
              {unreadNotifCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setInAppNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                  }
                  className="text-[12.5px] font-semibold text-[#1877F2] cursor-pointer"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="space-y-2">
              {inAppNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() =>
                    setInAppNotifications((prev) =>
                      prev.map((n) => (n.id === notif.id ? { ...n, unread: false } : n))
                    )
                  }
                  className={`p-3 rounded-xl flex items-start gap-3 cursor-pointer ${
                    notif.unread
                      ? isDark
                        ? 'bg-[#1877F2]/15'
                        : 'bg-[#E7F3FF]/75'
                      : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] leading-snug">{notif.text}</p>
                    <p className={`text-[11px] mt-1 font-medium ${notif.unread ? 'text-[#1877F2]' : mutedText}`}>
                      {notif.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* MENU / SETTINGS, PAGES, THEME, HELP & SUPPORT (Screenshots 4-5) */}
        {/* =============================================================== */}
        {activeTab === 'menu' && (
          <div className="p-3.5 space-y-3 pb-8">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-[22px] font-extrabold">Menu</h2>
              <button
                type="button"
                onClick={() => setSettingsExpanded((v) => !v)}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                  isDark ? 'bg-[#3A3B3C]' : 'bg-[#E4E6EB]'
                }`}
                aria-label="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Card + Switcher Dropdown (Matching Screenshot 4) */}
            <div className={`${cardBg} rounded-2xl p-3 border ${hairline} space-y-2.5`}>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (activePage) {
                      setViewingPageId(activePage.id);
                    } else {
                      setOwnProfileOpen(true);
                    }
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                >
                  {activePage ? (
                    activePageAvatarUrl ? (
                      <img
                        src={activePageAvatarUrl}
                        alt={activePage.name}
                        className="w-11 h-11 rounded-full object-cover border border-black/10 shrink-0"
                      />
                    ) : (
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center font-black text-[19px] text-[#A16D1A] shrink-0"
                        style={{ background: '#F7D78C' }}
                      >
                        {(activePage.name[0] || 'P').toUpperCase()}
                      </div>
                    )
                  ) : userAvatarUrl ? (
                    <img
                      src={userAvatarUrl}
                      alt={activeAccount.fullName}
                      className="w-11 h-11 rounded-full object-cover border border-black/10 shrink-0"
                    />
                  ) : (
                    <DefaultSilhouetteAvatar sizeClass="w-11 h-11" isDark={isDark} />
                  )}
                  <div className="min-w-0">
                    <p className="text-[15.5px] font-bold truncate">
                      {activePage ? activePage.name : activeAccount.fullName}
                    </p>
                    <p className={`text-[11.5px] ${mutedText}`}>
                      {activePage ? `Active Page · ${activePage.category}` : 'See your profile'}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setProfileSwitcherOpen(true)}
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                    isDark ? 'bg-[#3A3B3C]' : 'bg-[#E4E6EB]'
                  }`}
                  aria-label="Switch profile or create page"
                >
                  <ChevronDown className="w-5 h-5" />
                </button>
              </div>

              <button
                id="fb_menu_create_page_cta"
                type="button"
                onClick={() => setPageWizardOpen(true)}
                className={`w-full min-h-[38px] rounded-xl flex items-center justify-center gap-2 text-[13px] font-semibold cursor-pointer ${
                  isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#F0F2F5] text-[#050505]'
                }`}
              >
                <Plus className="w-4 h-4 text-[#1877F2]" />
                <span>
                  Create Facebook Page ({activeAccount.pages.length}/{MAX_PAGES_PER_ACCOUNT})
                </span>
              </button>
            </div>

            {/* Your Shortcuts (Created Pages — tapping switches into Page as main profile!) */}
            {activeAccount.pages.length > 0 && (
              <div className="space-y-2">
                <p className={`text-[12.5px] font-bold px-1 ${mutedText}`}>Your Pages</p>
                <div className="space-y-2">
                  {activeAccount.pages.map((pg) => {
                    const isActivePg = activePage?.id === pg.id;
                    return (
                      <button
                        key={pg.id}
                        type="button"
                        onClick={() => {
                          if (isActivePg) {
                            setViewingPageId(pg.id);
                          } else {
                            handleSwitchIdentity(pg.id, true);
                          }
                        }}
                        className={`w-full p-3 rounded-2xl border flex items-center justify-between text-left cursor-pointer ${hairline} ${cardBg}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-black text-[17px] text-[#A16D1A]"
                            style={{ background: '#F7D78C' }}
                          >
                            {(pg.name[0] || 'P').toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[14px] font-bold truncate">{pg.name}</p>
                            <p className={`text-[11.5px] truncate ${pg.disabled ? 'text-rose-500 font-semibold' : mutedText}`}>
                              {pg.disabled
                                ? 'Unpublished · Tap to appeal'
                                : isActivePg
                                  ? `Active profile · ${pg.category}`
                                  : `Switch to Page · ${pg.category}`}
                            </p>
                          </div>
                        </div>
                        {isActivePg ? (
                          <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5" />
                          </span>
                        ) : (
                          <ChevronLeft className="w-4 h-4 rotate-180 opacity-50 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2x2 Classic Facebook Menu Tiles */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPageWizardOpen(true)}
                className={`${cardBg} p-3.5 rounded-2xl border ${hairline} text-left space-y-1.5 cursor-pointer`}
              >
                <Flag className="w-5 h-5 text-orange-500" />
                <p className="text-[13.5px] font-bold">Pages</p>
                <p className={`text-[11px] ${mutedText}`}>
                  {activeAccount.pages.length}/{MAX_PAGES_PER_ACCOUNT} created
                </p>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('friends')}
                className={`${cardBg} p-3.5 rounded-2xl border ${hairline} text-left space-y-1.5 cursor-pointer`}
              >
                <Users className="w-5 h-5 text-[#1877F2]" />
                <p className="text-[13.5px] font-bold">Friends</p>
                <p className={`text-[11px] ${mutedText}`}>{activeAccount.friends.length} friends</p>
              </button>

              <button
                type="button"
                onClick={() => showToast('Saved posts are synced to your account.')}
                className={`${cardBg} p-3.5 rounded-2xl border ${hairline} text-left space-y-1.5 cursor-pointer`}
              >
                <Bookmark className="w-5 h-5 text-purple-500" />
                <p className="text-[13.5px] font-bold">Saved</p>
                <p className={`text-[11px] ${mutedText}`}>Bookmarks</p>
              </button>

              <button
                type="button"
                onClick={() => showToast('Marketplace listings follow your current region.')}
                className={`${cardBg} p-3.5 rounded-2xl border ${hairline} text-left space-y-1.5 cursor-pointer`}
              >
                <Store className="w-5 h-5 text-sky-500" />
                <p className="text-[13.5px] font-bold">Marketplace</p>
                <p className={`text-[11px] ${mutedText}`}>{regionInfo.country}</p>
              </button>
            </div>

            {/* Expandable Help and Support */}
            <div className={`${cardBg} rounded-2xl border ${hairline} overflow-hidden`}>
              <button
                type="button"
                onClick={() => setHelpExpanded((v) => !v)}
                className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-[14px] font-bold">
                  <HelpCircle className="w-5 h-5 text-[#65676B]" />
                  Help and support
                </span>
                {helpExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {helpExpanded && (
                <div className={`px-4 pb-3.5 pt-1 border-t ${hairline} space-y-2.5 text-[13px]`}>
                  <button
                    type="button"
                    onClick={() => showToast('Facebook Help Center: All systems normal.')}
                    className="w-full text-left py-1.5 font-medium cursor-pointer"
                  >
                    Help Center
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (setActiveApp) setActiveApp('mail');
                      else showToast('Check Gmail for Support Inbox messages.');
                    }}
                    className="w-full text-left py-1.5 font-medium cursor-pointer"
                  >
                    Support Inbox (View Meta Emails)
                  </button>
                  <button
                    type="button"
                    onClick={() => showToast('Report submitted to Community Support.')}
                    className="w-full text-left py-1.5 font-medium cursor-pointer"
                  >
                    Report a problem
                  </button>
                </div>
              )}
            </div>

            {/* Expandable Settings and Privacy (Theme, Region, VPN Stability, Avatar) */}
            <div className={`${cardBg} rounded-2xl border ${hairline} overflow-hidden`}>
              <button
                type="button"
                onClick={() => setSettingsExpanded((v) => !v)}
                className="w-full px-4 py-3.5 flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-[14px] font-bold">
                  <Settings className="w-5 h-5 text-[#65676B]" />
                  Settings and privacy
                </span>
                {settingsExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {settingsExpanded && (
                <div className={`border-t ${hairline} divide-y ${isDark ? 'divide-[#3E4042]' : 'divide-[#E4E6EB]'}`}>
                  <button
                    type="button"
                    onClick={() => setTheme(isDark ? 'light' : 'dark')}
                    className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
                      <div>
                        <p className="text-[13.5px] font-semibold">Dark mode</p>
                        <p className={`text-[11px] ${mutedText}`}>
                          Currently {isDark ? 'On' : 'Off'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[12px] font-semibold text-[#1877F2]">Toggle</span>
                  </button>

                  <div className="px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-[#1877F2]" />
                      <div>
                        <p className="text-[13.5px] font-semibold">Location &amp; VPN Status</p>
                        <p className={`text-[11px] ${mutedText}`}>
                          {regionInfo.country}
                          {regionInfo.isVpnActive
                            ? ` · ${activeVpnTier.name} (${activeVpnTier.stabilityLabel})`
                            : ' · Direct connection'}
                        </p>
                      </div>
                    </div>
                    {setActiveApp && (
                      <button
                        type="button"
                        onClick={() => setActiveApp('vpn')}
                        className="text-[12px] font-semibold text-[#1877F2] cursor-pointer"
                      >
                        VPN
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => menuAvatarInputRef.current?.click()}
                    className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Camera className="w-4 h-4 text-[#1877F2]" />
                      <span className="text-[13.5px] font-semibold">Update profile picture</span>
                    </div>
                    <span className="text-[12px] font-semibold text-[#1877F2]">Upload</span>
                  </button>

                  <button
                    id="fb_settings_delete_account_btn"
                    type="button"
                    onClick={() => setDeleteAccountModalOpen(true)}
                    className="w-full px-4 py-3 flex items-center justify-between text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Trash2 className="w-4 h-4 text-rose-500" />
                      <div>
                        <p className="text-[13.5px] font-semibold text-rose-500">Delete Account</p>
                        <p className={`text-[11px] ${mutedText}`}>
                          Permanently remove this account from iPhone
                        </p>
                      </div>
                    </div>
                    <span className="text-[12px] font-semibold text-rose-500">Delete</span>
                  </button>
                </div>
              )}
              <input
                ref={menuAvatarInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleUpdateMenuProfilePicture(e.target.files?.[0])}
              />
            </div>

            {/* Log Out */}
            <button
              id="fb_menu_logout_btn"
              type="button"
              onClick={handleLogout}
              className={`w-full min-h-[44px] rounded-xl font-semibold text-[14px] flex items-center justify-center gap-2 cursor-pointer ${
                isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
              }`}
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM NAVIGATION BAR (Home, Video, Friends, Notifications, Menu) */}
      <nav
        aria-label="Facebook navigation"
        className={`shrink-0 grid grid-cols-5 border-t ${hairline} ${cardBg} pb-1`}
      >
        {(
          [
            { id: 'home' as const, label: 'Home' },
            { id: 'video' as const, label: 'Video' },
            { id: 'friends' as const, label: 'Friends' },
            { id: 'notifications' as const, label: 'Notifications' },
            { id: 'menu' as const, label: 'Menu' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`fb_nav_${tab.id}`}
              type="button"
              onClick={() => {
                if (tab.id === 'home' && activeTab === 'home') {
                  handleRefreshFeed();
                } else {
                  setActiveTab(tab.id);
                  if (feedScrollRef.current) feedScrollRef.current.scrollTop = 0;
                }
              }}
              aria-label={tab.label}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                isActive ? 'text-[#1877F2]' : mutedText
              }`}
            >
              {isActive && (
                <span className="absolute top-0 inset-x-3 h-[2.5px] rounded-b-full bg-[#1877F2]" />
              )}
              {tab.id === 'home' && (
                <Home className={`w-[22px] h-[22px] ${isActive ? 'fill-[#1877F2]' : ''}`} />
              )}
              {tab.id === 'video' && <ReelsNavIcon active={isActive} />}
              {tab.id === 'friends' && <Users className="w-[22px] h-[22px]" />}
              {tab.id === 'notifications' && (
                <div className="relative">
                  <Bell className={`w-[22px] h-[22px] ${isActive ? 'fill-[#1877F2]' : ''}`} />
                  {unreadNotifCount > 0 && (
                    <span className="absolute -top-1 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#E41E3F] text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotifCount}
                    </span>
                  )}
                </div>
              )}
              {tab.id === 'menu' && (
                <div className="relative">
                  {userAvatarUrl ? (
                    <img
                      src={userAvatarUrl}
                      alt="Menu"
                      className={`w-[23px] h-[23px] rounded-full object-cover ${
                        isActive ? 'ring-2 ring-[#1877F2]' : ''
                      }`}
                    />
                  ) : (
                    <Menu className="w-[22px] h-[22px]" />
                  )}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* =================================================================== */}
      {/* MODAL: CREATE POST ("What's on your mind?" - Text, Photo, & Music)  */}
      {/* =================================================================== */}
      {composerOpen && (() => {
        const composerTargetPage =
          (viewingPageId ? activeAccount.pages.find((p) => p.id === viewingPageId) : null) ||
          activePage;
        return (
        <div className={`absolute inset-0 z-[60] flex flex-col pt-11 ${surfaceBg}`}>
          <form onSubmit={handlePublishUserPost} className="flex flex-col h-full">
            <div className={`px-3.5 py-2.5 border-b ${hairline} flex items-center justify-between`}>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(false);
                    setMusicPickerOpen(false);
                  }}
                  className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
                <span className="text-[15.5px] font-bold">Create post</span>
              </div>
              <button
                type="submit"
                disabled={
                  isPublishingPost ||
                  (!composerText.trim() && composerPhotos.length === 0 && !composerMusicTrack)
                }
                className="px-4 min-h-[34px] rounded-lg bg-[#1877F2] text-white text-[13px] font-semibold disabled:opacity-45 cursor-pointer"
              >
                {isPublishingPost ? 'Posting…' : 'Post'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-center gap-2.5">
                {composerTargetPage ? (
                  activePage?.id === composerTargetPage.id && activePageAvatarUrl ? (
                    <img
                      src={activePageAvatarUrl}
                      alt={composerTargetPage.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-black text-[17px] text-[#A16D1A]"
                      style={{ background: '#F7D78C' }}
                    >
                      {(composerTargetPage.name[0] || 'P').toUpperCase()}
                    </div>
                  )
                ) : userAvatarUrl ? (
                  <img
                    src={userAvatarUrl}
                    alt={activeAccount.fullName}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <DefaultSilhouetteAvatar sizeClass="w-10 h-10" isDark={isDark} />
                )}
                <div>
                  <p className="text-[14px] font-bold">
                    {composerTargetPage ? composerTargetPage.name : activeAccount.fullName}
                  </p>
                  <p className={`text-[11.5px] flex items-center gap-1 ${mutedText}`}>
                    <Globe className="w-3 h-3" />{' '}
                    {composerTargetPage
                      ? `Posting as Page · ${composerTargetPage.category}`
                      : `Public · ${activeAccount.accountCountry || regionInfo.country}`}
                  </p>
                </div>
              </div>

              {composerBg && composerPhotos.length === 0 && !composerMusicTrack ? (
                <div
                  className="w-full min-h-[200px] rounded-2xl p-5 flex items-center justify-center"
                  style={{ background: composerBg }}
                >
                  <textarea
                    rows={4}
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder="What's on your mind?"
                    className="w-full bg-transparent text-white placeholder-white/75 text-center text-[19px] font-bold focus:outline-none resize-none"
                  />
                </div>
              ) : (
                <textarea
                  rows={4}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  placeholder="What's on your mind?"
                  className="w-full bg-transparent text-[16px] leading-relaxed focus:outline-none resize-none"
                />
              )}

              {composerPhotos.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`text-[12px] font-bold ${mutedText}`}>
                      {composerPhotos.length} photo{composerPhotos.length > 1 ? 's' : ''} selected
                    </span>
                    <div className="flex items-center gap-3">
                      {composerPhotos.length < 12 && (
                        <button
                          type="button"
                          onClick={() => composerPhotoInputRef.current?.click()}
                          className="text-[12px] font-bold text-[#1877F2] flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add more
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setComposerPhotos([])}
                        className="text-[12px] font-semibold text-rose-500 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                  <div
                    className={`grid gap-1.5 ${
                      composerPhotos.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
                    }`}
                  >
                    {composerPhotos.map((item) => (
                      <div
                        key={item.id}
                        className="relative rounded-xl overflow-hidden border border-black/10"
                      >
                        <img
                          src={item.previewUrl}
                          alt="Selected post photo"
                          className={`w-full object-cover ${
                            composerPhotos.length === 1 ? 'max-h-[220px]' : 'h-[125px]'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setComposerPhotos((prev) => prev.filter((p) => p.id !== item.id))
                          }
                          className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Attached Music Preview Card */}
              {composerMusicTrack && (
                <div className="p-3 rounded-2xl bg-gradient-to-r from-[#1877F2] to-purple-700 text-white flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${composerMusicTrack.coverGradient} flex items-center justify-center shrink-0`}
                    >
                      <Music className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold truncate">{composerMusicTrack.title}</p>
                      <p className="text-[11px] text-white/80 truncate">{composerMusicTrack.artist}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComposerMusicTrack(null)}
                    className="w-7 h-7 rounded-full bg-black/30 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Music Picker Panel */}
              {musicPickerOpen && (
                <div className={`rounded-2xl border p-3 space-y-2 ${hairline} ${cardBg}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold flex items-center gap-1.5">
                      <Music className="w-4 h-4 text-rose-500" /> Choose a track
                    </span>
                    <button
                      type="button"
                      onClick={() => setMusicPickerOpen(false)}
                      className="text-xs font-semibold text-[#1877F2] cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                  <div className="max-h-44 overflow-y-auto space-y-1.5">
                    {availableMusicTracks.map((track) => {
                      const active = composerMusicTrack?.id === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onClick={() => {
                            setComposerMusicTrack(track);
                            setComposerBg('');
                            setMusicPickerOpen(false);
                          }}
                          className={`w-full p-2 rounded-xl flex items-center justify-between text-left transition cursor-pointer ${
                            active
                              ? 'bg-[#1877F2]/15 border border-[#1877F2]'
                              : isDark
                                ? 'hover:bg-[#3A3B3C]'
                                : 'hover:bg-[#F0F2F5]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-lg bg-gradient-to-br ${track.coverGradient} flex items-center justify-center text-white shrink-0`}
                            >
                              <Music className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[13px] font-bold truncate">{track.title}</p>
                              <p className={`text-[11px] truncate ${mutedText}`}>{track.artist}</p>
                            </div>
                          </div>
                          {active && <Check className="w-4 h-4 text-[#1877F2] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Background Gradient Picker */}
              {composerPhotos.length === 0 && !composerMusicTrack && (
                <div className="flex items-center gap-2 pt-2">
                  {COMPOSER_GRADIENTS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setComposerBg(g.value)}
                      aria-label={`Background ${g.label}`}
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                        composerBg === g.value ? 'ring-2 ring-[#1877F2]' : hairline
                      }`}
                      style={g.value ? { background: g.value } : undefined}
                    >
                      {!g.value && <span className="text-[10px] font-bold">Aa</span>}
                      {composerBg === g.value && g.value && <Check className="w-4 h-4 text-white" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={`px-4 py-3 pb-6 border-t ${hairline} flex items-center justify-between gap-3`}>
              <button
                type="button"
                onClick={() => composerPhotoInputRef.current?.click()}
                className="flex items-center gap-2 text-[13.5px] font-semibold text-[#45BD62] cursor-pointer"
              >
                <ImageIcon className="w-5 h-5" />
                <span>{composerPhotos.length > 0 ? `Photos (${composerPhotos.length})` : 'Photos'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMusicPickerOpen((v) => !v)}
                className="flex items-center gap-2 text-[13.5px] font-semibold text-rose-500 cursor-pointer"
              >
                <Music className="w-5 h-5" />
                <span>Music</span>
              </button>
              <input
                ref={composerPhotoInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const items = await readSelectedComposerFiles(e.target.files);
                  e.target.value = '';
                  if (items.length === 0) return;
                  setComposerPhotos((prev) => [...prev, ...items].slice(0, 12));
                  setComposerBg('');
                }}
              />
            </div>
          </form>
        </div>
        );
      })()}

      {/* =================================================================== */}
      {/* BOTTOM SHEET: POST COMMENTS                                         */}
      {/* =================================================================== */}
      {activeCommentPost && (
        <div
          className="absolute inset-0 z-40 bg-black/50 flex flex-col justify-end"
          onClick={() => setActiveCommentPost(null)}
        >
          <div
            className={`${cardBg} rounded-t-3xl max-h-[75%] flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`px-4 py-3 border-b ${hairline} flex items-center justify-between`}>
              <span className="text-[14.5px] font-bold truncate">
                Comments · {activeCommentPost.authorName}
              </span>
              <button
                type="button"
                onClick={() => setActiveCommentPost(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {[
                ...activeCommentPost.sampleComments,
                ...(customCommentsByPost[activeCommentPost.id] || []),
              ].map((cmt) => (
                <div key={cmt.id} className="flex items-start gap-2.5">
                  <CreatorAvatar
                    src={`https://i.pravatar.cc/150?u=${encodeURIComponent(cmt.avatarSeed)}`}
                    name={cmt.author}
                    bgGradient="linear-gradient(135deg, #1877F2, #0C4A9E)"
                    sizeClass="w-8 h-8"
                  />
                  <div className="flex-1 min-w-0">
                    <div
                      className={`inline-block rounded-2xl px-3 py-2 text-[13px] ${
                        isDark ? 'bg-[#3A3B3C]' : 'bg-[#F0F2F5]'
                      }`}
                    >
                      <p className="font-bold text-[12.5px] leading-tight">{cmt.author}</p>
                      <p className="mt-0.5 leading-snug">{cmt.text}</p>
                    </div>
                    <div className={`flex items-center gap-3 px-2 mt-1 text-[11px] font-semibold ${mutedText}`}>
                      <span>{cmt.timeLabel}</span>
                      <span>Like</span>
                      <span>Reply</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSubmitComment}
              className={`p-3 border-t ${hairline} flex items-center gap-2`}
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder={`Comment as ${activeAccount.firstName}…`}
                className={`flex-1 min-h-[40px] px-3.5 rounded-full border text-[13px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
              />
              <button
                type="submit"
                disabled={!commentInput.trim()}
                aria-label="Send comment"
                className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: STORY VIEWER                                                 */}
      {/* =================================================================== */}
      {activeStoryPreview && (
        <div
          className="absolute inset-0 z-50 flex flex-col justify-between p-5 pt-14 text-white"
          style={{ background: activeStoryPreview.bgGradient }}
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                const st = activeStoryPreview;
                setActiveStoryPreview(null);
                openCreatorProfile({
                  creatorId: st.creatorId,
                  name: st.name,
                  avatarUrl: st.avatarUrl,
                  avatarBg: st.avatarBg,
                  verified: st.verified,
                  category: 'Digital creator',
                  location: regionInfo.country,
                });
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <CreatorAvatar
                src={activeStoryPreview.avatarUrl}
                name={activeStoryPreview.name}
                bgGradient={activeStoryPreview.avatarBg}
                sizeClass="w-9 h-9"
              />
              <div>
                <div className="flex items-center gap-1">
                  <p className="text-[13.5px] font-bold">{activeStoryPreview.name}</p>
                  {activeStoryPreview.verified && <FacebookVerifiedBadge className="w-3.5 h-3.5" />}
                </div>
                <p className="text-[11px] text-white/75">{activeStoryPreview.tagline}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActiveStoryPreview(null)}
              className="w-9 h-9 rounded-full bg-black/35 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="text-center px-4">
            <p className="text-[22px] font-extrabold tracking-tight leading-snug">
              {activeStoryPreview.tagline}
            </p>
            <p className="text-[13px] text-white/80 mt-2">
              {regionInfo.country} · Story highlight
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveStoryPreview(null)}
            className="w-full min-h-[44px] rounded-full bg-white/15 backdrop-blur-sm text-white font-semibold text-[13.5px] cursor-pointer"
          >
            Close story
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* BOTTOM SHEET: PROFILE & PAGE SWITCHER (Switches Main Identity!)     */}
      {/* =================================================================== */}
      {profileSwitcherOpen && (
        <div
          className="absolute inset-0 z-50 bg-black/50 flex flex-col justify-end"
          onClick={() => setProfileSwitcherOpen(false)}
        >
          <div
            className={`${cardBg} rounded-t-3xl p-4 pb-7 space-y-3`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-zinc-400/50 mx-auto mb-1" />
            <p className="text-[15px] font-extrabold px-1">Your profiles &amp; Pages</p>

            {/* Personal Profile */}
            <button
              type="button"
              onClick={() => {
                if (!activePage) {
                  setProfileSwitcherOpen(false);
                  setOwnProfileOpen(true);
                } else {
                  handleSwitchIdentity(null, false);
                }
              }}
              className={`w-full p-2.5 rounded-xl flex items-center justify-between cursor-pointer ${
                !activePage
                  ? isDark
                    ? 'bg-[#3A3B3C]/60'
                    : 'bg-[#F0F2F5]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {userAvatarUrl ? (
                  <img src={userAvatarUrl} alt="You" className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <DefaultSilhouetteAvatar sizeClass="w-10 h-10" isDark={isDark} />
                )}
                <div className="text-left min-w-0">
                  <span className="text-[14px] font-bold truncate block">{activeAccount.fullName}</span>
                  <span className={`text-[11px] ${mutedText}`}>Personal profile</span>
                </div>
              </div>
              {!activePage && (
                <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </button>

            {/* User Created Pages */}
            {activeAccount.pages.map((pg) => {
              const isSelected = activePage?.id === pg.id;
              return (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      setProfileSwitcherOpen(false);
                      setViewingPageId(pg.id);
                    } else {
                      handleSwitchIdentity(pg.id, true);
                    }
                  }}
                  className={`w-full p-2.5 rounded-xl flex items-center justify-between cursor-pointer ${
                    isSelected
                      ? isDark
                        ? 'bg-[#3A3B3C]/60'
                        : 'bg-[#F0F2F5]'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-black text-[17px] text-[#A16D1A]"
                      style={{ background: '#F7D78C' }}
                    >
                      {(pg.name[0] || 'P').toUpperCase()}
                    </div>
                    <div className="text-left min-w-0">
                      <p className="text-[14px] font-bold truncate">{pg.name}</p>
                      <p className={`text-[11px] ${pg.disabled ? 'text-rose-500' : mutedText}`}>
                        {pg.disabled ? 'Unpublished' : `${pg.pageType} Page · ${pg.category}`}
                      </p>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="w-5 h-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              );
            })}

            {/* Create Facebook Page CTA */}
            <button
              type="button"
              onClick={() => {
                setProfileSwitcherOpen(false);
                setPageWizardOpen(true);
              }}
              className="w-full p-2.5 rounded-xl flex items-center gap-3 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isDark ? 'bg-[#3A3B3C]' : 'bg-[#E4E6EB]'}`}>
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-[14px] font-semibold">
                Create Facebook Page ({activeAccount.pages.length}/{MAX_PAGES_PER_ACCOUNT})
              </span>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PHASE 2 & 3 OVERLAYS: PROFILES, PAGE WIZARD, PAGE VIEW, MESSENGER   */}
      {/* =================================================================== */}
      {ownProfileOpen && (
        <FacebookOwnProfileView
          account={activeAccount}
          userAvatarUrl={userAvatarUrl}
          userPosts={userPosts.filter((p) => !p.pageId)}
          isDark={isDark}
          onBack={() => setOwnProfileOpen(false)}
          onOpenComposer={() => setComposerOpen(true)}
          onOpenFriendsTab={() => setActiveTab('friends')}
          onAccountUpdated={(updated, newAvatar) => {
            setActiveAccount(updated);
            setAccounts(readFacebookAccounts());
            if (newAvatar !== undefined) setUserAvatarUrl(newAvatar);
            showToast('Profile updated.');
          }}
        />
      )}

      {viewingCreatorProfile && (
        <FacebookCreatorProfileView
          profile={viewingCreatorProfile}
          isDark={isDark}
          isFollowing={followedCreatorIdSet.has(viewingCreatorProfile.creatorId)}
          isFriend={friendIdSet.has(viewingCreatorProfile.creatorId)}
          isRequestSent={pendingRequestIdSet.has(viewingCreatorProfile.creatorId)}
          onBack={() => setViewingCreatorProfile(null)}
          onToggleFollow={() =>
            handleFollowToggle({
              creatorId: viewingCreatorProfile.creatorId,
              name: viewingCreatorProfile.name,
              avatarUrl: viewingCreatorProfile.avatarUrl,
              verified: viewingCreatorProfile.verified,
              category: viewingCreatorProfile.category,
              region: viewingCreatorProfile.location,
            })
          }
          onSendFriendRequest={() =>
            handleSendFriendReq({
              personId: viewingCreatorProfile.creatorId,
              name: viewingCreatorProfile.name,
              avatarUrl: viewingCreatorProfile.avatarUrl,
              avatarBg: viewingCreatorProfile.avatarBg,
              location: viewingCreatorProfile.location,
              verified: viewingCreatorProfile.verified,
              category: viewingCreatorProfile.category,
              mutualCount: viewingCreatorProfile.mutualFriendsCount,
            })
          }
          onCancelFriendRequest={() =>
            handleCancelFriendReq(viewingCreatorProfile.creatorId, viewingCreatorProfile.name)
          }
          onMessage={(peer) => {
            setViewingCreatorProfile(null);
            openMessengerWithPeer(peer);
          }}
        />
      )}

      {activeViewingPage && (
        <FacebookPageDetailView
          account={activeAccount}
          page={activeViewingPage}
          pagePosts={userPosts.filter((p) => p.pageId === activeViewingPage.id)}
          isDark={isDark}
          onBack={() => setViewingPageId(null)}
          onOpenComposer={() => setComposerOpen(true)}
          onOpenSwitcher={() => setProfileSwitcherOpen(true)}
          onOpenMessenger={() => openMessengerWithPeer(null)}
          onAccountUpdated={(updated, newPageAvatar) => {
            setActiveAccount(updated);
            setAccounts(readFacebookAccounts());
            if (newPageAvatar !== undefined && activePage?.id === activeViewingPage.id) {
              setActivePageAvatarUrl(newPageAvatar);
            }
          }}
        />
      )}

      {pageWizardOpen && (
        <FacebookPageWizard
          account={activeAccount}
          isDark={isDark}
          onClose={() => setPageWizardOpen(false)}
          onPageCreated={(updatedAcc, createdPg) => {
            setActiveAccount(updatedAcc);
            setAccounts(readFacebookAccounts());
            setPageWizardOpen(false);
            // Switch directly into the newly created Page with "Switching profile..." screen!
            handleSwitchIdentity(createdPg.id, true);
            showToast(`${createdPg.name} is now live! Confirmation emailed.`);
          }}
        />
      )}

      {messengerOpen && (
        <FacebookMessengerOverlay
          account={activeAccount}
          isDark={isDark}
          initialPeer={messengerTargetPeer}
          suggestedContacts={suggestedFriends}
          onClose={() => {
            setMessengerOpen(false);
            setMessengerTargetPeer(null);
          }}
          onTriggerNotification={onTriggerNotification}
        />
      )}

      {/* Cloud-Connected Business Ad Messenger Modal */}
      {activeCloudAdChat && activeAccount && (
        <div className="absolute inset-0 z-[72] bg-black/55 backdrop-blur-[1px] flex items-end justify-center">
          <div className={`w-full max-w-md h-[72%] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl ${cardBg}`}>
            <div className={`px-4 py-3 border-b ${hairline} flex items-center justify-between gap-2 shrink-0`}>
              <div className="min-w-0">
                <p className="text-[14px] font-bold truncate">{activeCloudAdChat.advertiserName}</p>
                <p className={`text-[10.5px] ${mutedText}`}>Cloud-connected ad inquiry</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCloudAdChat(null)}
                className="w-8 h-8 rounded-full bg-slate-500/15 flex items-center justify-center cursor-pointer"
                aria-label="Close cloud chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2">
              {(!activeCloudThread || activeCloudThread.messages.length === 0) ? (
                <p className={`text-center text-[12px] py-8 ${mutedText}`}>
                  Start a conversation with {activeCloudAdChat.advertiserName} about this sponsored post.
                </p>
              ) : (
                activeCloudThread.messages.map((m) => {
                  const mine = m.sender === 'viewer';
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] px-3 py-2 rounded-2xl text-[13px] leading-snug ${
                          mine
                            ? 'bg-[#1877F2] text-white rounded-br-sm'
                            : isDark
                              ? 'bg-[#3A3B3C] text-white rounded-bl-sm'
                              : 'bg-slate-200 text-slate-900 rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className={`p-3 pb-6 border-t ${hairline} flex items-center gap-2 shrink-0`}>
              <input
                type="text"
                value={cloudChatInput}
                onChange={(e) => setCloudChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && cloudChatInput.trim()) {
                    const txt = cloudChatInput.trim();
                    setCloudChatInput('');
                    void sendCloudAdMessage({
                      ad: activeCloudAdChat,
                      viewerAccountId: activeAccount.id,
                      viewerName: activeAccount.fullName,
                      viewerCountry: activeAccount.accountCountry || 'Nigeria',
                      sender: 'viewer',
                      text: txt,
                      existingMessages: activeCloudThread?.messages || [],
                    });
                  }
                }}
                placeholder={`Message ${activeCloudAdChat.advertiserName}...`}
                className={`flex-1 min-w-0 rounded-full px-3.5 py-2 text-[12.5px] outline-none ${
                  isDark ? 'bg-[#3A3B3C] text-white placeholder:text-zinc-400' : 'bg-slate-100 text-slate-900'
                }`}
              />
              <button
                type="button"
                disabled={!cloudChatInput.trim()}
                onClick={() => {
                  const txt = cloudChatInput.trim();
                  if (!txt) return;
                  setCloudChatInput('');
                  void sendCloudAdMessage({
                    ad: activeCloudAdChat,
                    viewerAccountId: activeAccount.id,
                    viewerName: activeAccount.fullName,
                    viewerCountry: activeAccount.accountCountry || 'Nigeria',
                    sender: 'viewer',
                    text: txt,
                    existingMessages: activeCloudThread?.messages || [],
                  });
                }}
                className="w-9 h-9 rounded-full bg-[#1877F2] disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Send cloud message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-SCREEN "Switching profile..." OVERLAY (Matches Reference Screenshot 1) */}
      {isSwitchingProfile && (
        <div
          id="fb_switching_profile_overlay"
          className={`absolute inset-0 z-[70] flex flex-col items-center justify-center gap-4 ${
            isDark ? 'bg-[#18191A] text-[#B0B3B8]' : 'bg-white text-[#65676B]'
          }`}
        >
          <div
            className={`w-9 h-9 rounded-full border-[3.5px] animate-spin ${
              isDark
                ? 'border-zinc-700 border-t-zinc-200'
                : 'border-zinc-200 border-t-zinc-700'
            }`}
          />
          <p className="text-[15px] font-medium tracking-tight">Switching profile...</p>
        </div>
      )}

      {/* Delete Account Confirmation & 3s Loading Modal (Accessible from Settings) */}
      {deleteAccountModalOpen && (
        <div className="absolute inset-0 z-[80] bg-black/75 backdrop-blur-xs flex items-center justify-center p-5">
          <div className={`w-full max-w-[320px] rounded-2xl p-5 border shadow-2xl space-y-4 ${cardBg} ${hairline}`}>
            {isDeletingAccount ? (
              <div className="py-6 flex flex-col items-center justify-center gap-3 text-center">
                <div className="w-10 h-10 rounded-full border-[3px] border-rose-500/25 border-t-rose-500 animate-spin" />
                <p className="text-[15px] font-bold">Deleting account...</p>
                <p className={`text-[12px] ${mutedText}`}>
                  Removing credentials and data from this iPhone
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <h3 className="text-[17px] font-extrabold text-rose-500">Are you sure?</h3>
                  <p className={`text-[13px] leading-relaxed ${mutedText}`}>
                    Deleting <strong>{activeAccount.fullName}</strong> will permanently erase this account from this iPhone. Its email and password can never be used to log in again.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeleteAccountModalOpen(false)}
                    className={`flex-1 min-h-[42px] rounded-xl font-semibold text-[13.5px] cursor-pointer ${
                      isDark ? 'bg-[#3A3B3C] text-white' : 'bg-[#E4E6EB] text-[#050505]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeleteAccount}
                    className="flex-1 min-h-[42px] rounded-xl bg-rose-600 text-white font-semibold text-[13.5px] cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Subtle Bottom Toast */}
      {toastMsg && (
        <div className="absolute bottom-16 inset-x-4 z-50 flex justify-center pointer-events-none">
          <div className="bg-zinc-900/92 text-white text-[12px] font-medium px-4 py-2 rounded-full shadow-lg">
            {toastMsg}
          </div>
        </div>
      )}
    </div>
  );
};
