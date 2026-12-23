import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  Camera,
  Edit3,
  Plus,
  MoreHorizontal,
  UserPlus,
  UserCheck,
  MessageCircle,
  MapPin,
  Briefcase,
  GraduationCap,
  Heart,
  Info,
  X,
  AlertTriangle,
  ThumbsUp,
  Share2,
  Music,
  Flag,
  Menu,
  ChevronDown,
  BarChart2,
  Megaphone,
  Image as ImageIcon,
} from 'lucide-react';
import {
  FacebookAccount,
  FacebookGender,
  FacebookPage,
  FacebookUserPost,
  formatFacebookCount,
  getPostMediaKeys,
  updateFacebookAccount,
} from '../lib/facebook';
import {
  getFacebookCoverPhoto,
  getFacebookPageAvatar,
  getFacebookPageCover,
  saveFacebookCoverPhoto,
  saveFacebookPageAvatar,
  saveFacebookPageCover,
  saveFacebookProfilePicture,
} from '../lib/facebookDb';
import { FacebookCreatorProfileData } from '../lib/facebookFeedEngine';
import { MessengerPeerTarget } from './FacebookMessengerOverlay';
import { FbMultiPhotoGrid } from './FbMultiPhotoGrid';

const VerifiedTick: React.FC = () => (
  <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0 inline-block ml-1">
    <circle cx="10" cy="10" r="9.5" fill="#1877F2" />
    <path d="M8.5 13.6L5.3 10.4L6.6 9.1L8.5 11L13.4 6.1L14.7 7.4L8.5 13.6Z" fill="#FFFFFF" />
  </svg>
);

// ============================================================================
// 1. CREATOR / FRIEND PROFILE VIEW (Matches User Screenshots 2 & 10)
// ============================================================================

interface CreatorProfileViewProps {
  profile: FacebookCreatorProfileData;
  isDark: boolean;
  isFollowing: boolean;
  isFriend: boolean;
  isRequestSent: boolean;
  onBack: () => void;
  onToggleFollow: () => void;
  onSendFriendRequest: () => void;
  onCancelFriendRequest: () => void;
  onMessage: (peer: MessengerPeerTarget) => void;
}

export const FacebookCreatorProfileView: React.FC<CreatorProfileViewProps> = ({
  profile,
  isDark,
  isFollowing,
  isFriend,
  isRequestSent,
  onBack,
  onToggleFollow,
  onSendFriendRequest,
  onCancelFriendRequest,
  onMessage,
}) => {
  const [subTab, setSubTab] = useState<'posts' | 'about' | 'reels' | 'photos'>('posts');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const bgClass = isDark ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-white text-[#050505]';
  const cardBg = isDark ? 'bg-[#242526]' : 'bg-white';
  const mutedText = isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]';
  const hairline = isDark ? 'border-[#3E4042]' : 'border-[#E4E6EB]';
  const neutralBtn = isDark ? 'bg-[#3A3B3C] text-[#E4E6EB]' : 'bg-[#E4E6EB] text-[#050505]';

  return (
    <div
      id="fb_creator_profile_view"
      className={`absolute inset-0 z-40 flex flex-col pt-11 overflow-y-auto ${bgClass}`}
    >
      {/* Top Bar */}
      <div className={`px-3 py-2 border-b flex items-center justify-between sticky top-0 z-20 ${bgClass} ${hairline}`}>
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <p className="text-[14.5px] font-bold truncate max-w-[210px]">{profile.name}</p>
        <div className="w-9" />
      </div>

      {/* Cover Photo Banner */}
      <div className="h-40 w-full relative" style={{ background: profile.coverGradient }}>
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
      </div>

      {/* Avatar + Name + Stats + Bio */}
      <div className={`px-4 pb-4 ${cardBg}`}>
        <div className="-mt-16 mb-2.5 flex items-end justify-between">
          <div
            className={`w-28 h-28 rounded-full ring-4 overflow-hidden shadow-md ${
              isDark ? 'ring-[#18191A]' : 'ring-white'
            }`}
          >
            {avatarFailed ? (
              <div
                className="w-full h-full flex items-center justify-center text-white text-2xl font-black"
                style={{ background: profile.avatarBg }}
              >
                {profile.name.slice(0, 2).toUpperCase()}
              </div>
            ) : (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>
        </div>

        <h1 className="text-[22px] font-extrabold leading-tight flex items-center flex-wrap">
          {profile.name}
          {profile.verified && <VerifiedTick />}
        </h1>

        <p className={`text-[13px] font-semibold mt-1 ${mutedText}`}>
          {profile.isCreatorMode ? (
            <>
              <span className={isDark ? 'text-white' : 'text-black'}>
                {formatFacebookCount(profile.followersCount)}
              </span>{' '}
              followers ·{' '}
              <span className={isDark ? 'text-white' : 'text-black'}>
                {formatFacebookCount(profile.followingCount)}
              </span>{' '}
              following
            </>
          ) : (
            <>
              <span className={isDark ? 'text-white' : 'text-black'}>
                {formatFacebookCount(profile.friendsCount)}
              </span>{' '}
              friends
            </>
          )}
        </p>

        <p className="text-[13.5px] mt-2 leading-snug">{profile.bio}</p>

        {/* Primary Action Buttons: Follow/Add Friend + Message + More */}
        <div className="flex items-center gap-2 mt-3.5">
          {profile.isCreatorMode ? (
            <button
              type="button"
              onClick={onToggleFollow}
              className={`flex-1 min-h-[38px] rounded-lg font-semibold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer ${
                isFollowing ? neutralBtn : 'bg-[#1877F2] text-white'
              }`}
            >
              {isFollowing ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {isFollowing ? 'Following' : 'Follow'}
            </button>
          ) : isFriend ? (
            <button
              type="button"
              className={`flex-1 min-h-[38px] rounded-lg font-semibold text-[13.5px] flex items-center justify-center gap-1.5 ${neutralBtn}`}
            >
              <UserCheck className="w-4 h-4" /> Friends
            </button>
          ) : isRequestSent ? (
            <button
              type="button"
              onClick={onCancelFriendRequest}
              className={`flex-1 min-h-[38px] rounded-lg font-semibold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer ${neutralBtn}`}
            >
              Cancel request
            </button>
          ) : (
            <button
              type="button"
              onClick={onSendFriendRequest}
              className="flex-1 min-h-[38px] rounded-lg bg-[#1877F2] text-white font-semibold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Add friend
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              onMessage({
                peerId: profile.creatorId,
                peerName: profile.name,
                peerAvatarUrl: profile.avatarUrl,
                peerAvatarBg: profile.avatarBg,
                peerVerified: profile.verified,
                peerSubtitle: `${profile.category} · ${profile.location}`,
              })
            }
            className={`flex-1 min-h-[38px] rounded-lg font-semibold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer ${neutralBtn}`}
          >
            <MessageCircle className="w-4 h-4" /> Message
          </button>

          <button
            type="button"
            onClick={onToggleFollow}
            className={`w-10 min-h-[38px] rounded-lg flex items-center justify-center shrink-0 cursor-pointer ${neutralBtn}`}
            aria-label="More options"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sub-Tabs: Posts / About / Reels / Photos */}
      <div className={`px-4 py-2 border-y flex items-center gap-2 ${hairline} ${cardBg}`}>
        {(['posts', 'about', 'reels', 'photos'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSubTab(t)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold capitalize cursor-pointer ${
              subTab === t
                ? 'bg-[#E7F3FF] text-[#1877F2] dark:bg-[#263951] dark:text-[#4599FF]'
                : mutedText
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Details Card */}
      <div className={`px-4 py-3.5 border-b space-y-2.5 ${hairline} ${cardBg}`}>
        <h3 className="text-[15.5px] font-extrabold">Details</h3>
        <div className="flex items-center gap-2.5 text-[13.5px]">
          <Info className={`w-4 h-4 shrink-0 ${mutedText}`} />
          <span>
            Profile · <strong>{profile.category}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[13.5px]">
          <MapPin className={`w-4 h-4 shrink-0 ${mutedText}`} />
          <span>
            Lives in <strong>{profile.location}</strong>
          </span>
        </div>
      </div>

      {/* Posts / About Body */}
      <div className="p-3 space-y-3 pb-10">
        {subTab === 'about' ? (
          <div className={`p-4 rounded-xl border space-y-3 text-[13.5px] ${hairline} ${cardBg}`}>
            <p className="font-bold text-[15px]">About {profile.name}</p>
            <p className={mutedText}>{profile.bio}</p>
            <p>
              <span className={mutedText}>Category: </span>
              <strong>{profile.category}</strong>
            </p>
            <p>
              <span className={mutedText}>Location: </span>
              <strong>{profile.location}</strong>
            </p>
          </div>
        ) : (
          profile.posts.map((post) => (
            <article
              key={post.id}
              className={`rounded-xl border overflow-hidden ${hairline} ${cardBg}`}
            >
              <div className="p-3 flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: profile.avatarBg }}
                >
                  {avatarFailed ? (
                    profile.name.slice(0, 2).toUpperCase()
                  ) : (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div>
                  <p className="text-[13.5px] font-bold leading-tight">{profile.name}</p>
                  <p className={`text-[11px] ${mutedText}`}>
                    {post.timeLabel} · {profile.location}
                  </p>
                </div>
              </div>
              <p className="px-3 pb-2.5 text-[13.5px] whitespace-pre-line leading-snug">
                {post.fullCaption || post.caption}
              </p>
              {post.visual && (
                <div
                  className="h-44 px-5 flex flex-col items-center justify-center text-center text-white"
                  style={{ background: post.visual.gradient }}
                >
                  <p className="text-[16px] font-extrabold leading-snug">{post.visual.headline}</p>
                  {post.visual.subline && (
                    <p className="text-[11.5px] opacity-85 mt-1">{post.visual.subline}</p>
                  )}
                </div>
              )}
              <div className={`px-3 py-2 border-t flex items-center justify-between text-[12px] ${hairline} ${mutedText}`}>
                <span className="flex items-center gap-1">
                  <ThumbsUp className="w-3.5 h-3.5" /> {formatFacebookCount(post.reactionsCount)}
                </span>
                <span>{formatFacebookCount(post.commentsCount)} comments</span>
                <span className="flex items-center gap-1">
                  <Share2 className="w-3.5 h-3.5" /> {formatFacebookCount(post.sharesCount)}
                </span>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. OWN USER PROFILE VIEW + EDIT PROFILE MODAL (Matches Screenshot 3)
// ============================================================================

interface OwnProfileViewProps {
  account: FacebookAccount;
  userAvatarUrl: string | null;
  userPosts: FacebookUserPost[];
  isDark: boolean;
  onBack: () => void;
  onOpenComposer: () => void;
  onOpenFriendsTab: () => void;
  onAccountUpdated: (updated: FacebookAccount, newAvatarUrl?: string | null) => void;
}

export const FacebookOwnProfileView: React.FC<OwnProfileViewProps> = ({
  account,
  userAvatarUrl,
  userPosts,
  isDark,
  onBack,
  onOpenComposer,
  onOpenFriendsTab,
  onAccountUpdated,
}) => {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'posts' | 'photos' | 'reels'>('posts');
  const [editOpen, setEditOpen] = useState(false);

  // Edit form fields
  const [editBio, setEditBio] = useState(account.bio || '');
  const [editWork, setEditWork] = useState(account.work || '');
  const [editEducation, setEditEducation] = useState(account.education || '');
  const [editLivesIn, setEditLivesIn] = useState(account.livesIn || '');
  const [editHometown, setEditHometown] = useState(account.hometown || '');
  const [editRelationship, setEditRelationship] = useState(account.relationship || '');
  const [editGender, setEditGender] = useState<FacebookGender>(account.gender || 'Male');
  const [editNote, setEditNote] = useState(account.note || '');
  const [noteModalOpen, setNoteModalOpen] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void getFacebookCoverPhoto(account.id).then((url) => {
      if (active) setCoverUrl(url);
    });
    return () => {
      active = false;
    };
  }, [account.id]);

  const handleUploadAvatar = async (file: File | undefined) => {
    if (!file) return;
    const saved = await saveFacebookProfilePicture(account.id, file);
    const updated = updateFacebookAccount(account.id, (acc) => ({
      ...acc,
      hasProfilePicture: true,
    }));
    if (updated) onAccountUpdated(updated, saved);
  };

  const handleUploadCover = async (file: File | undefined) => {
    if (!file) return;
    const saved = await saveFacebookCoverPhoto(account.id, file);
    setCoverUrl(saved);
    const updated = updateFacebookAccount(account.id, (acc) => ({
      ...acc,
      hasCoverPhoto: true,
    }));
    if (updated) onAccountUpdated(updated);
  };

  const handleSaveEditProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateFacebookAccount(account.id, (acc) => ({
      ...acc,
      bio: editBio.trim(),
      work: editWork.trim(),
      education: editEducation.trim(),
      livesIn: editLivesIn.trim(),
      hometown: editHometown.trim(),
      relationship: editRelationship.trim(),
      gender: editGender,
    }));
    if (updated) onAccountUpdated(updated);
    setEditOpen(false);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateFacebookAccount(account.id, (acc) => ({
      ...acc,
      note: editNote.trim(),
    }));
    if (updated) onAccountUpdated(updated);
    setNoteModalOpen(false);
  };

  const bgClass = isDark ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-white text-[#050505]';
  const cardBg = isDark ? 'bg-[#242526]' : 'bg-white';
  const mutedText = isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]';
  const hairline = isDark ? 'border-[#3E4042]' : 'border-[#E4E6EB]';
  const neutralBtn = isDark ? 'bg-[#3A3B3C] text-[#E4E6EB]' : 'bg-[#E4E6EB] text-[#050505]';
  const inputBg = isDark
    ? 'bg-[#3A3B3C] border-[#4E4F50] text-white'
    : 'bg-[#F5F6F7] border-[#CCD0D5] text-[#050505]';

  return (
    <div
      id="fb_own_profile_view"
      className={`absolute inset-0 z-40 flex flex-col pt-11 overflow-y-auto ${bgClass}`}
    >
      {/* Top Nav */}
      <div className={`px-3 py-2 border-b flex items-center justify-between sticky top-0 z-20 ${bgClass} ${hairline}`}>
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <p className="text-[15px] font-bold truncate">{account.fullName}</p>
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          aria-label="Edit profile"
        >
          <Edit3 className="w-4 h-4" />
        </button>
      </div>

      {/* Cover Photo Area (Matches Screenshot 3) */}
      <div
        onClick={() => coverInputRef.current?.click()}
        className={`h-40 w-full relative flex flex-col items-center justify-center cursor-pointer ${
          isDark ? 'bg-[#2E3033]' : 'bg-[#E4E6EB]'
        }`}
      >
        {coverUrl ? (
          <img src={coverUrl} alt="Cover" className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center gap-1.5 text-[13px] font-semibold">
            <Camera className="w-4 h-4" />
            <span>Add cover photo</span>
          </div>
        )}
        <span className="absolute bottom-2.5 right-3 w-9 h-9 rounded-full bg-[#E4E6EB] text-black flex items-center justify-center shadow">
          <Camera className="w-4 h-4" />
        </span>
      </div>

      <input
        ref={coverInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleUploadCover(e.target.files?.[0])}
      />
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void handleUploadAvatar(e.target.files?.[0])}
      />

      {/* Profile Header Section */}
      <div className={`px-4 pb-4 ${cardBg}`}>
        <div className="-mt-16 mb-2 flex items-end justify-between relative">
          <div className="relative">
            {/* Share a note bubble (Matching Screenshot 3) */}
            <button
              type="button"
              onClick={() => setNoteModalOpen(true)}
              className={`absolute -top-6 left-20 z-10 px-3 py-1 rounded-2xl shadow text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                isDark ? 'bg-[#3A3B3C] text-white' : 'bg-white text-[#65676B] border border-[#E4E6EB]'
              }`}
            >
              {account.note || 'Share a note...'}
            </button>

            <div
              onClick={() => avatarInputRef.current?.click()}
              className={`w-28 h-28 rounded-full ring-4 overflow-hidden relative flex items-center justify-center cursor-pointer ${
                isDark ? 'ring-[#18191A] bg-zinc-700' : 'ring-white bg-[#D8DADF]'
              }`}
            >
              {userAvatarUrl ? (
                <img src={userAvatarUrl} alt={account.fullName} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-black text-zinc-500">
                  {account.firstName.slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#E4E6EB] text-black flex items-center justify-center shadow cursor-pointer"
              aria-label="Update profile photo"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>
        </div>

        <h1 className="text-[22px] font-extrabold leading-tight">{account.fullName}</h1>
        {account.bio ? (
          <p className="text-[13.5px] mt-1.5 leading-snug">{account.bio}</p>
        ) : (
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="text-[13px] font-semibold text-[#1877F2] mt-1 cursor-pointer"
          >
            + Add bio
          </button>
        )}

        {/* Action Buttons Row: Add to story + Edit profile + More */}
        <div className="flex items-center gap-2 mt-3.5">
          <button
            type="button"
            onClick={onOpenComposer}
            className="flex-1 min-h-[38px] rounded-lg bg-[#1877F2] text-white font-semibold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add to story
          </button>
          <button
            id="fb_edit_profile_btn"
            type="button"
            onClick={() => setEditOpen(true)}
            className={`flex-1 min-h-[38px] rounded-lg font-semibold text-[13px] flex items-center justify-center gap-1.5 cursor-pointer ${neutralBtn}`}
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit profile
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className={`px-4 py-2 border-y flex items-center gap-2 ${hairline} ${cardBg}`}>
        {(['posts', 'photos', 'reels'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSubTab(t)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold capitalize cursor-pointer ${
              subTab === t
                ? 'bg-[#E7F3FF] text-[#1877F2] dark:bg-[#263951] dark:text-[#4599FF]'
                : mutedText
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Details Section */}
      <div className={`px-4 py-3.5 border-b space-y-2.5 ${hairline} ${cardBg}`}>
        <h3 className="text-[15.5px] font-extrabold">Details</h3>
        {account.work && (
          <div className="flex items-center gap-2.5 text-[13.5px]">
            <Briefcase className={`w-4 h-4 shrink-0 ${mutedText}`} />
            <span>Works at <strong>{account.work}</strong></span>
          </div>
        )}
        {account.education && (
          <div className="flex items-center gap-2.5 text-[13.5px]">
            <GraduationCap className={`w-4 h-4 shrink-0 ${mutedText}`} />
            <span>Studied at <strong>{account.education}</strong></span>
          </div>
        )}
        {account.livesIn && (
          <div className="flex items-center gap-2.5 text-[13.5px]">
            <MapPin className={`w-4 h-4 shrink-0 ${mutedText}`} />
            <span>Lives in <strong>{account.livesIn}</strong></span>
          </div>
        )}
        {account.relationship && (
          <div className="flex items-center gap-2.5 text-[13.5px]">
            <Heart className={`w-4 h-4 shrink-0 ${mutedText}`} />
            <span>{account.relationship}</span>
          </div>
        )}
        <div className="flex items-center gap-2.5 text-[13.5px]">
          <Info className={`w-4 h-4 shrink-0 ${mutedText}`} />
          <span>Gender · <strong>{account.gender}</strong></span>
        </div>

        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="w-full min-h-[36px] mt-1 rounded-lg bg-[#E7F3FF] text-[#1877F2] dark:bg-[#263951] dark:text-[#4599FF] font-semibold text-[13px] cursor-pointer"
        >
          Edit public details
        </button>
      </div>

      {/* Friends Section */}
      <div className={`px-4 py-3.5 border-b flex items-center justify-between ${hairline} ${cardBg}`}>
        <div>
          <h3 className="text-[15.5px] font-extrabold">Friends</h3>
          <p className={`text-[12.5px] ${mutedText}`}>
            {account.friends.length} {account.friends.length === 1 ? 'friend' : 'friends'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onBack();
            onOpenFriendsTab();
          }}
          className="text-[13.5px] font-semibold text-[#1877F2] cursor-pointer"
        >
          Find friends
        </button>
      </div>

      {/* Posts Section */}
      <div className="p-3 space-y-3 pb-12">
        <div
          onClick={onOpenComposer}
          className={`p-3 rounded-xl border flex items-center gap-2.5 cursor-pointer ${hairline} ${cardBg}`}
        >
          <div className="w-9 h-9 rounded-full overflow-hidden bg-zinc-300 shrink-0">
            {userAvatarUrl && (
              <img src={userAvatarUrl} alt="You" className="w-full h-full object-cover" />
            )}
          </div>
          <span className={`text-[13.5px] ${mutedText}`}>What&apos;s on your mind?</span>
        </div>

        {userPosts.length === 0 ? (
          <p className={`text-center text-xs py-6 ${mutedText}`}>
            No posts yet. Tap &ldquo;What&apos;s on your mind?&rdquo; to share a post, photo, or music.
          </p>
        ) : (
          userPosts.map((post) => (
            <article key={post.id} className={`rounded-xl border overflow-hidden ${hairline} ${cardBg}`}>
              <div className="p-3">
                <p className="text-[13.5px] font-bold">{post.authorName}</p>
                <p className={`text-[11px] ${mutedText}`}>
                  {new Date(post.createdAt).toLocaleDateString()}
                </p>
              </div>
              {post.text && (
                <p className="px-3 pb-2.5 text-[14px] whitespace-pre-line">{post.text}</p>
              )}
              {getPostMediaKeys(post).length > 0 && (
                <FbMultiPhotoGrid
                  mediaKeys={getPostMediaKeys(post)}
                  source="post"
                  variant="post"
                />
              )}
              {post.musicTrack && (
                <div className="mx-3 mb-3 p-2.5 rounded-xl bg-gradient-to-r from-[#1877F2] to-indigo-700 text-white flex items-center gap-2.5">
                  <Music className="w-5 h-5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold truncate">{post.musicTrack.title}</p>
                    <p className="text-[11px] opacity-85 truncate">{post.musicTrack.artist}</p>
                  </div>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      {/* NOTE MODAL */}
      {noteModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveNote}
            className={`w-full max-w-xs rounded-2xl p-4 space-y-3 ${cardBg}`}
          >
            <h3 className="text-[15px] font-bold">Share a note</h3>
            <input
              type="text"
              maxLength={60}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Share a quick thought..."
              className={`w-full min-h-[42px] px-3 rounded-xl border text-[13.5px] focus:outline-none ${inputBg}`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${neutralBtn}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#1877F2] text-white text-xs font-bold cursor-pointer"
              >
                Share
              </button>
            </div>
          </form>
        </div>
      )}

      {/* EDIT PROFILE MODAL */}
      {editOpen && (
        <div
          id="fb_edit_profile_modal"
          className={`absolute inset-0 z-50 flex flex-col pt-11 ${bgClass}`}
        >
          <div className={`px-3 py-2.5 border-b flex items-center justify-between ${hairline}`}>
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-[15.5px] font-bold">Edit Profile</h3>
            <button
              type="button"
              onClick={handleSaveEditProfile}
              className="text-[14px] font-bold text-[#1877F2] px-2 cursor-pointer"
            >
              Save
            </button>
          </div>

          <form onSubmit={handleSaveEditProfile} className="flex-1 overflow-y-auto p-4 space-y-4 pb-10">
            <div>
              <label className="block text-[13px] font-bold mb-1">Bio</label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Describe yourself..."
                className={`w-full p-3 rounded-xl border text-[13.5px] focus:outline-none focus:border-[#1877F2] ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">Gender</label>
              <div className="grid grid-cols-2 gap-2">
                {(['Male', 'Female'] as FacebookGender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setEditGender(g)}
                    className={`min-h-[42px] rounded-xl border font-semibold text-[13.5px] cursor-pointer ${
                      editGender === g
                        ? 'bg-[#1877F2] border-[#1877F2] text-white'
                        : inputBg
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">Work</label>
              <input
                type="text"
                value={editWork}
                onChange={(e) => setEditWork(e.target.value)}
                placeholder="Company or role"
                className={`w-full min-h-[42px] px-3 rounded-xl border text-[13.5px] ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">Education</label>
              <input
                type="text"
                value={editEducation}
                onChange={(e) => setEditEducation(e.target.value)}
                placeholder="School or university"
                className={`w-full min-h-[42px] px-3 rounded-xl border text-[13.5px] ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">Current city</label>
              <input
                type="text"
                value={editLivesIn}
                onChange={(e) => setEditLivesIn(e.target.value)}
                placeholder="e.g. Lagos, Nigeria"
                className={`w-full min-h-[42px] px-3 rounded-xl border text-[13.5px] ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">Hometown</label>
              <input
                type="text"
                value={editHometown}
                onChange={(e) => setEditHometown(e.target.value)}
                placeholder="e.g. Port Harcourt"
                className={`w-full min-h-[42px] px-3 rounded-xl border text-[13.5px] ${inputBg}`}
              />
            </div>

            <div>
              <label className="block text-[13px] font-bold mb-1">Relationship status</label>
              <select
                value={editRelationship}
                onChange={(e) => setEditRelationship(e.target.value)}
                className={`w-full min-h-[42px] px-3 rounded-xl border text-[13.5px] ${inputBg}`}
              >
                <option value="">Not specified</option>
                <option value="Single">Single</option>
                <option value="In a relationship">In a relationship</option>
                <option value="Engaged">Engaged</option>
                <option value="Married">Married</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-full bg-[#1877F2] text-white font-semibold text-[14.5px] cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 3. USER FACEBOOK PAGE PROFILE VIEW (Matches Reference Screenshot 2)
// ============================================================================

interface FacebookPageDetailViewProps {
  account: FacebookAccount;
  page: FacebookPage;
  pagePosts: FacebookUserPost[];
  isDark: boolean;
  onBack: () => void;
  onOpenComposer: () => void;
  onOpenSwitcher: () => void;
  onOpenMessenger?: () => void;
  onAccountUpdated: (updated: FacebookAccount, newPageAvatarUrl?: string | null) => void;
}

export const FacebookPageDetailView: React.FC<FacebookPageDetailViewProps> = ({
  account,
  page,
  pagePosts,
  isDark,
  onBack,
  onOpenComposer,
  onOpenSwitcher,
  onOpenMessenger,
  onAccountUpdated,
}) => {
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<'all' | 'photos' | 'reels'>('all');
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [advertiseOpen, setAdvertiseOpen] = useState(false);

  const [editNote, setEditNote] = useState(page.note || '');
  const [editBio, setEditBio] = useState(page.bio || '');
  const [editCategory, setEditCategory] = useState(page.category || 'Personal blog');
  const [boostToast, setBoostToast] = useState<string | null>(null);

  const avatarRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void getFacebookPageAvatar(page.id).then((u) => active && setAvatarUrl(u));
    void getFacebookPageCover(page.id).then((u) => active && setCoverUrl(u));
    setEditNote(page.note || '');
    setEditBio(page.bio || '');
    setEditCategory(page.category || 'Personal blog');
    return () => {
      active = false;
    };
  }, [page.id, page.note, page.bio, page.category]);

  const handleAppealPage = () => {
    const updated = updateFacebookAccount(account.id, (acc) => ({
      ...acc,
      pages: acc.pages.map((p) => (p.id === page.id ? { ...p, appealSubmitted: true } : p)),
    }));
    if (updated) onAccountUpdated(updated);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateFacebookAccount(account.id, (acc) => ({
      ...acc,
      pages: acc.pages.map((p) => (p.id === page.id ? { ...p, note: editNote.trim() } : p)),
    }));
    if (updated) onAccountUpdated(updated);
    setNoteModalOpen(false);
  };

  const handleSaveEditPage = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = updateFacebookAccount(account.id, (acc) => ({
      ...acc,
      pages: acc.pages.map((p) =>
        p.id === page.id
          ? {
              ...p,
              bio: editBio.trim(),
              category: editCategory.trim() || p.category,
            }
          : p
      ),
    }));
    if (updated) onAccountUpdated(updated);
    setEditModalOpen(false);
  };

  const bgClass = isDark ? 'bg-[#18191A] text-[#E4E6EB]' : 'bg-white text-[#050505]';
  const cardBg = isDark ? 'bg-[#242526]' : 'bg-white';
  const gutterBg = isDark ? 'bg-[#111213]' : 'bg-[#E4E6EB]';
  const mutedText = isDark ? 'text-[#B0B3B8]' : 'text-[#65676B]';
  const hairline = isDark ? 'border-[#3E4042]' : 'border-[#E4E6EB]';
  const neutralBtn = isDark ? 'bg-[#3A3B3C] text-[#E4E6EB]' : 'bg-[#E4E6EB] text-[#050505]';
  const inputBg = isDark
    ? 'bg-[#3A3B3C] border-[#4E4F50] text-white'
    : 'bg-[#F5F6F7] border-[#CCD0D5] text-[#050505]';

  const initialLetter = (page.name.trim()[0] || 'P').toUpperCase();
  const visiblePosts = pagePosts.filter((p) => {
    if (subTab === 'photos') return getPostMediaKeys(p).length > 0;
    if (subTab === 'reels') return Boolean(p.musicTrack);
    return true;
  });

  return (
    <div
      id="fb_page_profile_view"
      className={`absolute inset-0 z-40 flex flex-col pt-11 overflow-y-auto ${bgClass}`}
    >
      {/* Cover Photo Header (Matches Screenshot 2) */}
      <div
        onClick={() => coverRef.current?.click()}
        className={`h-44 w-full relative shrink-0 cursor-pointer ${
          isDark ? 'bg-[#3A3B3C]' : 'bg-[#94969A]'
        }`}
      >
        {coverUrl && (
          <img src={coverUrl} alt="Page cover" className="w-full h-full object-cover" />
        )}

        {/* Top Bar Overlay Controls (Menu/Back, Edit Pencil, More ...) */}
        <div
          className="absolute top-2.5 inset-x-3 flex items-center justify-between z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-black/25 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              aria-label="Edit page"
              className="w-9 h-9 rounded-full bg-black/25 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSwitcher}
              aria-label="More options"
              className="w-9 h-9 rounded-full bg-black/25 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cover Camera Icon Bottom Right */}
        <span className="absolute bottom-8 right-3 w-8 h-8 rounded-full bg-black/35 text-white flex items-center justify-center">
          <Camera className="w-4 h-4" />
        </span>
      </div>

      {/* Rounded White/Dark Profile Sheet Overlapping Cover */}
      <div className={`-mt-6 rounded-t-3xl px-4 pb-4 relative z-10 ${cardBg}`}>
        {/* Centered Avatar + Share a note bubble */}
        <div className="flex flex-col items-center -mt-16">
          <div className="relative">
            {/* Share a note floating bubble */}
            <button
              type="button"
              onClick={() => setNoteModalOpen(true)}
              className={`absolute -top-6 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-full shadow-md text-[11.5px] font-medium whitespace-nowrap cursor-pointer ${
                isDark
                  ? 'bg-[#3A3B3C] text-white border border-[#4E4F50]'
                  : 'bg-white text-[#65676B] border border-[#E4E6EB]'
              }`}
            >
              {page.note || 'Share a note...'}
            </button>

            <div
              onClick={() => avatarRef.current?.click()}
              className={`w-32 h-32 rounded-full ring-4 overflow-hidden flex items-center justify-center cursor-pointer shadow-sm ${
                isDark ? 'ring-[#242526]' : 'ring-white'
              }`}
              style={!avatarUrl ? { background: '#F7D78C' } : undefined}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={page.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-[58px] font-black text-[#A16D1A] leading-none select-none">
                  {initialLetter}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => avatarRef.current?.click()}
              aria-label="Update page picture"
              className="absolute bottom-1 right-1 w-9 h-9 rounded-full bg-[#E4E6EB] text-black ring-2 ring-white flex items-center justify-center shadow cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>
          </div>

          {/* Page Name + Switcher Chevron Button with Red Dot */}
          <div className="mt-3 w-full flex items-center justify-center relative px-8">
            <h1 className="text-[22px] font-extrabold text-center leading-tight">
              {page.name}
            </h1>
            <button
              id="fb_page_profile_switcher_btn"
              type="button"
              onClick={onOpenSwitcher}
              aria-label="Switch profile"
              className={`absolute right-0 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${neutralBtn}`}
            >
              <ChevronDown className="w-5 h-5" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#E41E3F] ring-2 ring-white dark:ring-[#242526] absolute -top-0.5 -right-0.5" />
            </button>
          </div>

          <p className={`text-[13.5px] mt-0.5 ${mutedText}`}>{page.category}</p>
          <p className="text-[13px] font-bold mt-1.5 tabular-nums">
            {formatFacebookCount(page.followersCount)} followers{' '}
            <span className={`font-normal ${mutedText}`}>·</span>{' '}
            {formatFacebookCount(page.followingCount ?? 0)} following
          </p>
          {page.bio && (
            <p className={`text-[13px] text-center mt-1.5 max-w-[290px] leading-snug ${mutedText}`}>
              {page.bio}
            </p>
          )}
        </div>

        {/* Unpublished / Disabled Page Policy Banner */}
        {page.disabled && (
          <div className="mt-3.5 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-500 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[13.5px]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Your Page has been unpublished</span>
            </div>
            <p className="text-[12px] leading-snug">
              {page.name} was unpublished because it did not follow Facebook Community Standards or Page Policies. Check your Gmail for details.
            </p>
            {page.appealSubmitted ? (
              <p className="text-[11.5px] font-semibold text-amber-500">
                Appeal submitted — Meta Support Inbox is reviewing your Page.
              </p>
            ) : (
              <button
                type="button"
                onClick={handleAppealPage}
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Appeal Decision
              </button>
            )}
          </div>
        )}

        {/* Primary Action Row: Creator Dashboard (Blue) + Advertise (Grey) */}
        <div className="flex items-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={() => setDashboardOpen(true)}
            className="flex-[1.35] min-h-[40px] rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <BarChart2 className="w-4 h-4" />
            <span>Creator Dashboard</span>
          </button>
          <button
            type="button"
            onClick={() => setAdvertiseOpen(true)}
            className={`flex-1 min-h-[40px] rounded-lg font-semibold text-[13.5px] flex items-center justify-center gap-1.5 cursor-pointer ${neutralBtn}`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Advertise</span>
          </button>
        </div>
      </div>

      {/* Gutter Divider */}
      <div className={`h-2 w-full shrink-0 ${gutterBg}`} />

      {/* Sub-Tabs Row: All · Photos · Reels · More */}
      <div className={`px-4 py-2.5 flex items-center gap-2 border-b ${cardBg} ${hairline}`}>
        {(
          [
            ['all', 'All'],
            ['photos', 'Photos'],
            ['reels', 'Reels'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition cursor-pointer ${
              subTab === key
                ? 'bg-[#1877F2]/15 text-[#1877F2]'
                : mutedText
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setEditModalOpen(true)}
          className={`px-2.5 py-1.5 rounded-full text-[13px] font-semibold inline-flex items-center gap-0.5 cursor-pointer ${mutedText}`}
        >
          <span>More</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* At a glance */}
      <div className={`px-4 py-3.5 border-b ${cardBg} ${hairline}`}>
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-[16px] font-extrabold">At a glance</h2>
          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="text-[13px] font-semibold text-[#1877F2] cursor-pointer"
          >
            See all
          </button>
        </div>
        <button
          type="button"
          onClick={() => onOpenMessenger?.()}
          className="flex items-center gap-2.5 text-[13.5px] cursor-pointer"
        >
          <MessageCircle className="w-5 h-5" />
          <span>{page.name}</span>
        </button>
      </div>

      {/* All Posts Section + Page Composer */}
      <div className={`px-4 py-3.5 space-y-3 ${cardBg}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-extrabold">All posts</h2>
          <span className="text-[13px] font-semibold text-[#1877F2]">Filters</span>
        </div>

        {/* Composer Row using Page Avatar */}
        <div className="flex items-center gap-2.5 py-1">
          <div
            className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center shrink-0"
            style={!avatarUrl ? { background: '#F7D78C' } : undefined}
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt={page.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-[17px] font-black text-[#A16D1A]">{initialLetter}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenComposer}
            className={`flex-1 text-left text-[14px] py-2 cursor-pointer ${mutedText}`}
          >
            What&apos;s on your mind?
          </button>
          <button
            type="button"
            onClick={onOpenComposer}
            aria-label="Add photo post to page"
            className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${mutedText}`}
          >
            <ImageIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Page Published Posts List */}
      <div className={`flex-1 pb-10 space-y-2 pt-2 ${gutterBg}`}>
        {visiblePosts.length === 0 ? (
          <div className={`p-6 text-center text-[13px] ${cardBg} ${mutedText}`}>
            No posts on {page.name} yet. Tap &ldquo;What&apos;s on your mind?&rdquo; above to publish as your Page!
          </div>
        ) : (
          visiblePosts.map((post) => (
            <div key={post.id} className={`${cardBg} p-3.5 space-y-2.5`}>
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center shrink-0"
                  style={!avatarUrl ? { background: '#F7D78C' } : undefined}
                >
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={page.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[15px] font-black text-[#A16D1A]">{initialLetter}</span>
                  )}
                </div>
                <div>
                  <p className="text-[13.5px] font-bold leading-tight">{page.name}</p>
                  <p className={`text-[11px] ${mutedText}`}>Page post · Public</p>
                </div>
              </div>

              {post.bgGradient && getPostMediaKeys(post).length === 0 && !post.musicTrack ? (
                <div
                  className="w-full min-h-[160px] rounded-xl flex items-center justify-center p-5 text-center text-white text-[18px] font-bold"
                  style={{ background: post.bgGradient }}
                >
                  {post.text}
                </div>
              ) : (
                post.text && <p className="text-[14px] leading-snug whitespace-pre-wrap">{post.text}</p>
              )}

              {post.musicTrack && (
                <div className={`p-2.5 rounded-xl flex items-center gap-2.5 border ${hairline}`}>
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${post.musicTrack.coverGradient} flex items-center justify-center text-white shrink-0`}>
                    <Music className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold truncate">{post.musicTrack.title}</p>
                    <p className={`text-[11px] truncate ${mutedText}`}>{post.musicTrack.artist}</p>
                  </div>
                </div>
              )}

              {getPostMediaKeys(post).length > 0 && (
                <FbMultiPhotoGrid
                  mediaKeys={getPostMediaKeys(post)}
                  source="post"
                  variant="post"
                  rounded
                />
              )}

              <div className={`pt-2 border-t flex items-center justify-between text-[12px] ${hairline} ${mutedText}`}>
                <span className="flex items-center gap-1">
                  <ThumbsUp className="w-3.5 h-3.5" /> {post.likes}
                </span>
                <span className="flex items-center gap-1">
                  <Share2 className="w-3.5 h-3.5" /> {post.shares} shares
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Hidden File Inputs for Avatar & Cover */}
      <input
        ref={avatarRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const u = await saveFacebookPageAvatar(page.id, f);
          setAvatarUrl(u);
          const updated = updateFacebookAccount(account.id, (acc) => ({
            ...acc,
            pages: acc.pages.map((p) => (p.id === page.id ? { ...p, hasAvatar: true } : p)),
          }));
          if (updated) onAccountUpdated(updated, u);
        }}
      />
      <input
        ref={coverRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const u = await saveFacebookPageCover(page.id, f);
          setCoverUrl(u);
          const updated = updateFacebookAccount(account.id, (acc) => ({
            ...acc,
            pages: acc.pages.map((p) => (p.id === page.id ? { ...p, hasCover: true } : p)),
          }));
          if (updated) onAccountUpdated(updated);
        }}
      />

      {/* Share a Note Modal */}
      {noteModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setNoteModalOpen(false)}
        >
          <form
            onSubmit={handleSaveNote}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[320px] rounded-2xl p-4 space-y-3 shadow-2xl ${cardBg}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Page Note</h3>
              <button type="button" onClick={() => setNoteModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              maxLength={60}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Share a quick thought with followers..."
              className={`w-full min-h-[42px] px-3 rounded-xl border text-[13.5px] ${inputBg}`}
            />
            <button
              type="submit"
              className="w-full min-h-[40px] rounded-full bg-[#1877F2] text-white text-[13.5px] font-semibold cursor-pointer"
            >
              Share Note
            </button>
          </form>
        </div>
      )}

      {/* Edit Page Modal */}
      {editModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setEditModalOpen(false)}
        >
          <form
            onSubmit={handleSaveEditPage}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[330px] rounded-2xl p-4 space-y-3 shadow-2xl ${cardBg}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Edit Page Details</h3>
              <button type="button" onClick={() => setEditModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1">Category</label>
              <input
                type="text"
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className={`w-full min-h-[40px] px-3 rounded-xl border text-[13px] ${inputBg}`}
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1">Bio</label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                placeholder="Tell followers about your Page..."
                className={`w-full p-2.5 rounded-xl border text-[13px] resize-none ${inputBg}`}
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[40px] rounded-full bg-[#1877F2] text-white text-[13.5px] font-semibold cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Creator Dashboard Insights Sheet */}
      {dashboardOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end justify-center"
          onClick={() => setDashboardOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full rounded-t-3xl p-4 pb-8 space-y-3 ${cardBg}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold">Creator Dashboard</h3>
              <button type="button" onClick={() => setDashboardOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className={`text-[12px] ${mutedText}`}>
              Performance summary for <span className="font-semibold">{page.name}</span> (Last 28 days)
            </p>
            <div className="grid grid-cols-2 gap-2.5 tabular-nums">
              <div className={`p-3 rounded-xl border ${hairline}`}>
                <p className={`text-[11px] ${mutedText}`}>Followers</p>
                <p className="text-[19px] font-extrabold mt-0.5">
                  {formatFacebookCount(page.followersCount)}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${hairline}`}>
                <p className={`text-[11px] ${mutedText}`}>Page Reach</p>
                <p className="text-[19px] font-extrabold mt-0.5">
                  {formatFacebookCount(page.followersCount * 3 + pagePosts.length * 42)}
                </p>
              </div>
              <div className={`p-3 rounded-xl border ${hairline}`}>
                <p className={`text-[11px] ${mutedText}`}>Published Posts</p>
                <p className="text-[19px] font-extrabold mt-0.5">{pagePosts.length}</p>
              </div>
              <div className={`p-3 rounded-xl border ${hairline}`}>
                <p className={`text-[11px] ${mutedText}`}>Page Status</p>
                <p className={`text-[14px] font-extrabold mt-1 ${page.disabled ? 'text-rose-500' : 'text-emerald-500'}`}>
                  {page.disabled ? 'Unpublished' : 'Monetization Eligible'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Advertise / Boost Quick Modal */}
      {advertiseOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end justify-center"
          onClick={() => setAdvertiseOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full rounded-t-3xl p-4 pb-8 space-y-3 ${cardBg}`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold">Advertise {page.name}</h3>
              <button type="button" onClick={() => setAdvertiseOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className={`text-[12.5px] ${mutedText}`}>
              Promote your Creator Page posts to reach more followers across Facebook.
            </p>
            {boostToast && (
              <p className="text-[12px] font-semibold text-emerald-500">{boostToast}</p>
            )}
            <button
              type="button"
              onClick={() => {
                setBoostToast('Promotion preview queued! Publish posts to boost reach.');
                setTimeout(() => setBoostToast(null), 2600);
              }}
              className="w-full min-h-[42px] rounded-xl bg-[#1877F2] text-white font-semibold text-[13.5px] cursor-pointer"
            >
              Boost Page Audience
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
