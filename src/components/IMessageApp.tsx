import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, User, Lock, Globe, Plus, Send, Image as ImageIcon, 
  Settings, LogOut, ArrowLeft, ShieldCheck, CheckCircle2, AlertCircle, 
  Trash2, Check, CheckCheck, MoreVertical, X, Search, Edit3, Camera,
  Circle, RefreshCw, Phone, UserCheck, UserX, Sparkles, Users, Sliders,
  Bell, BellOff
} from 'lucide-react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { 
  auth,
  ensureFirebaseAuth,
  getUserProfile,
  saveUserProfile,
  getAllRegisteredUsers,
  subscribeToRegisteredUsers,
  subscribeToUserContacts,
  addContactForUser,
  deleteContactForUser,
  subscribeToThreadMessages,
  subscribeToUserMessages,
  sendMessageToFirestore,
  updateMessageStatusInFirestore,
  markThreadAsReadInFirestore,
  deleteMessageFromFirestore,
  toggleGlobalNotificationsInFirestore,
  toggleMuteThreadInFirestore,
  getThreadId,
  seedDefaultRegisteredUsers,
  createGroupInFirestore,
  updateGroupInFirestore,
  subscribeToUserGroups,
  UserProfile,
  ChatMessage,
  UserContact,
  GroupChat,
  formatPhoneNumber
} from '../lib/firebase';

interface IMessageAppProps {
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
}

interface CountryInfo {
  name: string;
  code: string;
  digits: number;
}

const COUNTRY_DIAL_CODES: CountryInfo[] = [
  { name: 'United States', code: '+1', digits: 10 },
  { name: 'Nigeria', code: '+234', digits: 10 },
  { name: 'United Kingdom', code: '+44', digits: 10 },
  { name: 'Canada', code: '+1', digits: 10 },
  { name: 'Ghana', code: '+233', digits: 9 },
  { name: 'South Africa', code: '+27', digits: 9 },
  { name: 'India', code: '+91', digits: 10 },
  { name: 'Germany', code: '+49', digits: 10 },
  { name: 'France', code: '+33', digits: 9 },
  { name: 'Australia', code: '+61', digits: 9 },
  { name: 'United Arab Emirates', code: '+971', digits: 9 }
];

const generateRandomPhoneNumber = (countryName: string): string => {
  const country = COUNTRY_DIAL_CODES.find(c => c.name === countryName) || COUNTRY_DIAL_CODES[0];
  let numStr = '';
  for (let i = 0; i < country.digits; i++) {
    const d = i === 0 ? Math.floor(Math.random() * 8) + 2 : Math.floor(Math.random() * 10);
    numStr += d;
  }
  if (country.digits === 10) {
    return `${country.code} (${numStr.slice(0,3)}) ${numStr.slice(3,6)}-${numStr.slice(6)}`;
  }
  return `${country.code} ${numStr.slice(0,3)} ${numStr.slice(3)}`;
};

const getAvatarBgColor = (name: string = '') => {
  const colors = [
    'bg-blue-600',
    'bg-indigo-600',
    'bg-purple-600',
    'bg-emerald-600',
    'bg-teal-600',
    'bg-amber-600',
    'bg-rose-600',
    'bg-pink-600'
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

interface AvatarProps {
  photoURL?: string | null;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  onClick?: (e?: React.MouseEvent) => void;
  showBorder?: boolean;
}

const Avatar: React.FC<AvatarProps> = ({
  photoURL,
  name = 'User',
  size = 'md',
  className = '',
  onClick,
  showBorder = false
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoURL]);

  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
    '2xl': 'w-24 h-24 text-3xl font-black'
  };

  const cleanName = (name || 'User').trim().replace(/^@/, '');
  const initial = (cleanName[0] || 'U').toUpperCase();
  const bgColor = getAvatarBgColor(name);
  const sizeClass = sizeClasses[size] || sizeClasses.md;
  const borderClass = showBorder ? 'border border-zinc-700/80 shadow-sm' : '';

  return (
    <div
      onClick={onClick ? (e) => { e.stopPropagation(); onClick(e); } : undefined}
      className={`relative rounded-full shrink-0 flex items-center justify-center font-bold text-white overflow-hidden select-none ${sizeClass} ${borderClass} ${onClick ? 'cursor-pointer hover:opacity-90 active:scale-95 transition' : ''} ${className}`}
    >
      {photoURL && !imgError ? (
        <img
          src={photoURL}
          alt={name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover rounded-full"
        />
      ) : (
        <div className={`w-full h-full ${bgColor} flex items-center justify-center font-bold text-white uppercase`}>
          {initial}
        </div>
      )}
    </div>
  );
};

// Persistent Set outside component to prevent infinite notification loops across remounts/re-renders
const globalNotifiedMessageIds = new Set<string>();

export const IMessageApp: React.FC<IMessageAppProps> = ({
  onTriggerNotification,
  addLog
}) => {
  // Auth & Profile States
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [view, setView] = useState<'register' | 'login' | 'chat' | 'settings'>('register');

  // Registration Form
  const [regName, setRegName] = useState<string>('');
  const [regCountry, setRegCountry] = useState<string>('United States');
  const [regPhone, setRegPhone] = useState<string>('');
  const [regHandle, setRegHandle] = useState<string>('');
  const [regAvatar, setRegAvatar] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);

  // Login Form
  const [loginPhone, setLoginPhone] = useState<string>('');
  const [loginError, setLoginError] = useState<string | null>(null);

  // Firebase Real-time State
  const [registeredUsers, setRegisteredUsers] = useState<UserProfile[]>([]);
  const [userSavedContacts, setUserSavedContacts] = useState<UserContact[]>([]);
  const [selectedContact, setSelectedContact] = useState<UserProfile | null>(null);
  const [userGroups, setUserGroups] = useState<GroupChat[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<GroupChat | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [allUserMessages, setAllUserMessages] = useState<ChatMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Input & Attachment
  const [textInput, setTextInput] = useState<string>('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isSending, setIsSending] = useState<boolean>(false);

  // Modals & Popovers
  const [isAddingContact, setIsAddingContact] = useState<boolean>(false);
  const [contactPhoneOrHandleInput, setContactPhoneOrHandleInput] = useState<string>('');
  const [addContactError, setAddContactError] = useState<string | null>(null);
  const [addContactSuccess, setAddContactSuccess] = useState<string | null>(null);

  // Group Creation Modal
  const [isCreatingGroup, setIsCreatingGroup] = useState<boolean>(false);
  const [newGroupName, setNewGroupName] = useState<string>('');
  const [newGroupPhoto, setNewGroupPhoto] = useState<string | null>(null);
  const [newGroupSelectedMembers, setNewGroupSelectedMembers] = useState<string[]>([]);
  const [createGroupError, setCreateGroupError] = useState<string | null>(null);
  const [isSubmittingGroup, setIsSubmittingGroup] = useState<boolean>(false);

  // Group Settings Modal
  const [isGroupSettingsOpen, setIsGroupSettingsOpen] = useState<boolean>(false);
  const [editGroupName, setEditGroupName] = useState<string>('');
  const [editGroupPhoto, setEditGroupPhoto] = useState<string | null>(null);

  // Profile Picture Viewer Lightbox State
  const [viewingAvatar, setViewingAvatar] = useState<{
    name: string;
    photoURL?: string | null;
    handle?: string;
  } | null>(null);

  // Edit Profile Modal
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(false);
  const [editName, setEditName] = useState<string>('');
  const [editHandle, setEditHandle] = useState<string>('');
  const [editPhone, setEditPhone] = useState<string>('');
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | null>(null);

  // Context Menu & Image View
  const [activeMessageContextMenu, setActiveMessageContextMenu] = useState<string | null>(null);
  const [expandedImage, setExpandedImage] = useState<string | null>(null);

  // In-App Banner Notification State
  const [activeBanner, setActiveBanner] = useState<{
    sender: UserProfile;
    preview: string;
  } | null>(null);

  // Confirm Delete Contact Modal
  const [deletingContact, setDeletingContact] = useState<UserProfile | null>(null);

  // Mute & Notification Errors
  const [muteError, setMuteError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const regAvatarInputRef = useRef<HTMLInputElement>(null);
  const editAvatarInputRef = useRef<HTMLInputElement>(null);
  const newGroupPhotoInputRef = useRef<HTMLInputElement>(null);
  const groupPhotoInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Notification Mute & Preference Action Handlers with strict error catching
  const handleToggleGlobalNotifications = async (enabled: boolean) => {
    if (!userProfile || !firebaseUid) return;
    const previousState = userProfile.globalNotifications !== false;

    setUserProfile(prev => prev ? { ...prev, globalNotifications: enabled } : null);
    setMuteError(null);

    try {
      await toggleGlobalNotificationsInFirestore(firebaseUid, enabled);
      if (addLog) addLog(`iMessage: Global notifications set to ${enabled}`);
    } catch (err: any) {
      console.error('Failed to update global notifications:', err);
      setUserProfile(prev => prev ? { ...prev, globalNotifications: previousState } : null);
      setMuteError('Failed to update notification settings. Reverted.');
      setTimeout(() => setMuteError(null), 3000);
    }
  };

  const handleToggleMuteThread = async (threadId: string) => {
    if (!userProfile || !firebaseUid) return;
    const currentMuted = Array.isArray(userProfile.mutedThreadIds) ? userProfile.mutedThreadIds : [];
    const isCurrentlyMuted = currentMuted.includes(threadId);
    const newMuted = isCurrentlyMuted 
      ? currentMuted.filter(id => id !== threadId)
      : [...currentMuted, threadId];

    setUserProfile(prev => prev ? { ...prev, mutedThreadIds: newMuted } : null);
    setMuteError(null);

    try {
      await toggleMuteThreadInFirestore(firebaseUid, threadId, !isCurrentlyMuted);
      if (addLog) addLog(`iMessage: ${!isCurrentlyMuted ? 'Muted' : 'Unmuted'} chat notifications for ${threadId}`);
    } catch (err: any) {
      console.error('Failed to update thread mute status:', err);
      setUserProfile(prev => prev ? { ...prev, mutedThreadIds: currentMuted } : null);
      setMuteError('Failed to update chat mute status. Reverted.');
      setTimeout(() => setMuteError(null), 3000);
    }
  };

  // Auto-generate phone number when switching to register view or changing country
  useEffect(() => {
    if (view === 'register' && !regPhone) {
      setRegPhone(generateRandomPhoneNumber(regCountry));
    }
  }, [view, regCountry]);

  // Sync edit fields when selected group changes
  useEffect(() => {
    if (selectedGroup) {
      setEditGroupName(selectedGroup.groupName);
      setEditGroupPhoto(selectedGroup.groupPhotoURL || null);
    }
  }, [selectedGroup]);

  const handleCountryChange = (countryName: string) => {
    setRegCountry(countryName);
    setRegPhone(generateRandomPhoneNumber(countryName));
  };

  // Helper for normalizing phone numbers (stripping spaces, hyphens, brackets, non-digits except leading +)
  const normalizePhone = (phone: string) => (phone || '').replace(/[\s\-\(\)]/g, '').toLowerCase();

  // Helper to resolve display name & handle for saved vs unsaved contacts
  const getContactDisplay = (contactUser: UserProfile) => {
    if (!contactUser) {
      return { displayName: 'Unknown User', handle: '@user', isSaved: false };
    }
    const saved = userSavedContacts.find(c => c && c.contactUid === contactUser.uid);
    const safeDisplayName = contactUser.displayName || 'iMessage User';
    if (saved && saved.displayName) {
      return {
        displayName: saved.displayName,
        handle: contactUser.handle || `@${safeDisplayName.toLowerCase().replace(/\s+/g, '_')}`,
        isSaved: true
      };
    }
    const fallbackHandle = contactUser.handle || `@${safeDisplayName.toLowerCase().replace(/\s+/g, '_')}`;
    return {
      displayName: contactUser.handle || safeDisplayName,
      handle: fallbackHandle,
      isSaved: false
    };
  };

  // 1. Initial Setup & Firebase Authentication
  useEffect(() => {
    let unsubscribeUsers: (() => void) | null = null;
    let unsubscribeAuth: (() => void) | null = null;

    setIsLoading(true);

    // Seed default registered users in Firestore if database is fresh
    seedDefaultRegisteredUsers().catch((err) => console.error("Error seeding default users:", err));

    // Real-time listener for registered users in Firebase
    unsubscribeUsers = subscribeToRegisteredUsers((users) => {
      setRegisteredUsers(users);
      setSelectedContact(prev => {
        if (!prev) return null;
        const updated = users.find(u => u.uid === prev.uid);
        return updated || prev;
      });
    });

    // Directly attach onAuthStateChanged listener to handle Firebase Auth state cleanly
    unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setFirebaseUid(user.uid);
        setRegError(null);

        try {
          const profile = await getUserProfile(user.uid);
          if (profile) {
            setUserProfile(profile);
            setView('chat');
          } else {
            setView('register');
          }
        } catch (err) {
          console.error("Error checking user profile on auth change:", err);
        } finally {
          setIsLoading(false);
        }
      } else {
        try {
          const cred = await signInAnonymously(auth);
          setFirebaseUid(cred.user.uid);
          setRegError(null);

          const profile = await getUserProfile(cred.user.uid);
          if (profile) {
            setUserProfile(profile);
            setView('chat');
          } else {
            setView('register');
          }
        } catch (err) {
          console.warn("Anonymous auth unavailable, using persistent device UID fallback:", err);
          let deviceUid = localStorage.getItem('imessage_device_uid');
          if (!deviceUid) {
            deviceUid = 'usr_' + Math.random().toString(36).substring(2, 12);
            localStorage.setItem('imessage_device_uid', deviceUid);
          }
          setFirebaseUid(deviceUid);
          setRegError(null);

          const profile = await getUserProfile(deviceUid);
          if (profile) {
            setUserProfile(profile);
            setView('chat');
          } else {
            setView('register');
          }
        } finally {
          setIsLoading(false);
        }
      }
    });

    return () => {
      if (unsubscribeAuth) unsubscribeAuth();
      if (unsubscribeUsers) unsubscribeUsers();
    };
  }, []);

  // 2. Real-time Subscriptions when User is Authenticated
  useEffect(() => {
    if (!firebaseUid) return;

    const unsubContacts = subscribeToUserContacts(firebaseUid, (contacts) => {
      setUserSavedContacts(contacts);
    });

    const groupIds = userGroups.map(g => g.id);
    const unsubAllMsgs = subscribeToUserMessages(firebaseUid, groupIds, (msgs) => {
      setAllUserMessages(msgs);
    });

    const unsubGroups = subscribeToUserGroups(firebaseUid, (groups) => {
      setUserGroups(groups);
      setSelectedGroup(prev => {
        if (!prev) return null;
        const updated = groups.find(g => g.id === prev.id);
        return updated || prev;
      });
    });

    return () => {
      unsubContacts();
      unsubAllMsgs();
      unsubGroups();
    };
  }, [firebaseUid, userGroups.map(g => g.id).join(',')]);

  // 3. Real-time Messages Subscription & Auto-Read Receipts for Selected Thread (Contact or Group)
  useEffect(() => {
    if (!firebaseUid || (!selectedContact && !selectedGroup)) {
      setMessages([]);
      return;
    }

    const threadId = selectedGroup 
      ? selectedGroup.id 
      : getThreadId(firebaseUid, selectedContact!.uid);

    // Immediately mark unread messages in this thread as read in Firestore!
    markThreadAsReadInFirestore(threadId, firebaseUid);

    // Subscribe to thread messages
    const unsubThread = subscribeToThreadMessages(threadId, firebaseUid, (threadMsgs) => {
      setMessages(threadMsgs);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    return () => {
      unsubThread();
    };
  }, [firebaseUid, selectedContact, selectedGroup]);

  // Scroll to bottom when messages list updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Calculate unread badge counts per contact using readBy array
  const getUnreadCountForContact = (contactUid: string): number => {
    if (selectedContact?.uid === contactUid || !firebaseUid) return 0;
    const threadId = getThreadId(firebaseUid, contactUid);
    return allUserMessages.filter(m => {
      if (m.threadId !== threadId || m.senderUid === firebaseUid) return false;
      if (Array.isArray(m.readBy)) return !m.readBy.includes(firebaseUid);
      return m.read === false;
    }).length;
  };

  // Calculate unread badge counts per group using readBy array
  const getUnreadCountForGroup = (groupId: string): number => {
    if (selectedGroup?.id === groupId || !firebaseUid) return 0;
    return allUserMessages.filter(m => {
      if (m.threadId !== groupId || m.senderUid === firebaseUid) return false;
      if (Array.isArray(m.readBy)) return !m.readBy.includes(firebaseUid);
      return m.read === false;
    }).length;
  };

  // 4. In-App Banner Notifications for incoming messages outside current active chat with Notification Blockers & Deduplication
  useEffect(() => {
    if (allUserMessages.length === 0 || !userProfile || !firebaseUid) return;

    const latestMsg = allUserMessages[allUserMessages.length - 1];
    if (!latestMsg || latestMsg.senderUid === firebaseUid || !latestMsg.id) return;

    // STRICT CHECK against global module-level Set: Have we already processed/notified for this specific message?
    if (globalNotifiedMessageIds.has(latestMsg.id)) return;

    // Mark message ID as notified/processed immediately to prevent re-firing across re-renders or component remounts
    globalNotifiedMessageIds.add(latestMsg.id);

    // Strict Rule 1: Is currentUser.globalNotifications true? (default true if undefined)
    const isGlobalEnabled = userProfile.globalNotifications !== false;
    if (!isGlobalEnabled) return; // Abort notification if global notifications are off

    // Strict Rule 2: Is incoming message's threadId inside currentUser.mutedThreadIds?
    const isThreadMuted = Array.isArray(userProfile.mutedThreadIds) && userProfile.mutedThreadIds.includes(latestMsg.threadId);
    if (isThreadMuted) return; // Abort notification if this specific chat is muted

    // Check if user is currently looking at this active chat thread
    const isCurrentlyInThisChat = selectedGroup 
      ? selectedGroup.id === latestMsg.threadId
      : selectedContact 
        ? getThreadId(firebaseUid, selectedContact.uid) === latestMsg.threadId
        : false;

    if (isCurrentlyInThisChat) return;

    // Check if unread by current user
    const isUnread = Array.isArray(latestMsg.readBy)
      ? !latestMsg.readBy.includes(firebaseUid)
      : latestMsg.read === false;

    if (isUnread) {
      const senderProfile = registeredUsers.find(u => u.uid === latestMsg.senderUid);
      const groupInfo = userGroups.find(g => g.id === latestMsg.threadId);
      const senderName = senderProfile ? getContactDisplay(senderProfile).displayName : 'Group Member';
      const notificationTitle = groupInfo 
        ? `Group: ${groupInfo.groupName}` 
        : `iMessage from ${senderName}`;
      const notificationBody = groupInfo 
        ? `${senderName}: ${latestMsg.text || 'Sent an image attachment'}`
        : (latestMsg.text || 'Sent an image attachment');

      setActiveBanner({
        sender: senderProfile || {
          uid: latestMsg.senderUid,
          displayName: notificationTitle,
          phoneNumber: '',
          handle: '',
          onlineStatus: 'online',
          createdAt: Date.now()
        },
        preview: notificationBody
      });

      if (onTriggerNotification) {
        onTriggerNotification(notificationTitle, notificationBody);
      }

      const timer = setTimeout(() => {
        setActiveBanner(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [allUserMessages, firebaseUid, selectedContact, selectedGroup, registeredUsers, userProfile, userGroups]);

  // Handle Account Registration
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (!regName.trim()) {
      setRegError('Please enter your full name.');
      return;
    }
    if (!regPhone.trim()) {
      setRegError('Please select a country to generate your phone number.');
      return;
    }

    let activeUid = firebaseUid || auth.currentUser?.uid;
    if (!activeUid) {
      try {
        const fbUser = await ensureFirebaseAuth();
        activeUid = fbUser.uid;
        setFirebaseUid(activeUid);
      } catch (err: any) {
        const errMsg = err?.message || 'Firebase authentication failed. Please try again.';
        setRegError(errMsg);
        alert(`Registration Error: ${errMsg}`);
        return;
      }
    }

    try {
      // ENFORCE SINGLE ACCOUNT RULE: Check if currentUser.uid already exists in users collection
      const existingProfile = await getUserProfile(activeUid);
      if (existingProfile) {
        setUserProfile(existingProfile);
        setView('chat');
        if (addLog) addLog(`iMessage: Existing user profile found for UID ${activeUid}, redirected directly to chat list.`);
        return;
      }

      const formattedPhone = formatPhoneNumber(regPhone);
      const handle = regHandle.trim()
        ? (regHandle.startsWith('@') ? regHandle.trim() : `@${regHandle.trim()}`)
        : `@${regName.trim().toLowerCase().replace(/\s+/g, '_')}`;

      const newProfile: UserProfile = {
        uid: activeUid,
        displayName: regName.trim(),
        phoneNumber: formattedPhone,
        handle,
        photoURL: regAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        onlineStatus: 'online',
        createdAt: Date.now()
      };

      await saveUserProfile(newProfile);
      setUserProfile(newProfile);
      setView('chat');

      if (addLog) addLog(`iMessage Firebase: Profile saved to Firestore for ${newProfile.displayName}`);
    } catch (err: any) {
      console.error('Registration error:', err);
      const errMsg = err?.message || 'Failed to create user profile in Firestore.';
      setRegError(errMsg);
      alert(`Registration Error: ${errMsg}`);
    }
  };

  // Handle Login via registered phone number
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginPhone.trim()) {
      setLoginError('Please enter phone number.');
      return;
    }

    const normInput = normalizePhone(loginPhone);
    const matchedUser = registeredUsers.find(u => 
      u && normalizePhone(u.phoneNumber) === normInput
    );

    if (matchedUser) {
      setUserProfile(matchedUser);
      setFirebaseUid(matchedUser.uid);
      setView('chat');
      setLoginPhone('');
      if (addLog) addLog(`iMessage: Logged in as ${matchedUser.displayName}`);
    } else {
      setLoginError('Phone number not found in Firebase registered users.');
    }
  };

  // Profile Edit Submission
  const handleProfileSave = async () => {
    if (!userProfile || !firebaseUid) return;

    const updatedProfile: UserProfile = {
      ...userProfile,
      displayName: editName.trim() || userProfile.displayName,
      handle: editHandle.trim() 
        ? (editHandle.startsWith('@') ? editHandle.trim() : `@${editHandle.trim()}`) 
        : userProfile.handle,
      phoneNumber: editPhone.trim() || userProfile.phoneNumber,
      photoURL: editAvatarUrl || userProfile.photoURL
    };

    await saveUserProfile(updatedProfile);
    setUserProfile(updatedProfile);
    setIsEditingProfile(false);
    if (addLog) addLog("iMessage: Updated profile details in Firebase.");
  };

  const handleOpenEditProfile = () => {
    if (!userProfile) return;
    setEditName(userProfile.displayName);
    setEditHandle(userProfile.handle || '');
    setEditPhone(userProfile.phoneNumber);
    setEditAvatarUrl(userProfile.photoURL || null);
    setIsEditingProfile(true);
  };

  // Add Contact by checking if they are registered in Firebase (Forgiving phone search)
  const handleAddContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddContactError(null);
    setAddContactSuccess(null);

    if (!contactPhoneOrHandleInput.trim()) {
      setAddContactError('Please enter phone number or handle.');
      return;
    }

    const rawInput = contactPhoneOrHandleInput.trim();
    const normalizedInputPhone = normalizePhone(rawInput);
    const searchHandle = rawInput.toLowerCase().replace(/^@/, '');

    // STRICT REQUIREMENT: Only allow adding contacts who exist in Firebase registered users collection!
    const targetUser = registeredUsers.find(u => {
      if (!u || u.uid === firebaseUid) return false;
      const userPhoneNorm = normalizePhone(u.phoneNumber);
      const userHandleNorm = (u.handle || '').toLowerCase().replace(/^@/, '');

      return (
        (userPhoneNorm && userPhoneNorm === normalizedInputPhone) ||
        (userHandleNorm && userHandleNorm === searchHandle)
      );
    });

    if (!targetUser) {
      setAddContactError('No registered iMessage account found for this phone number or handle in Firebase.');
      return;
    }

    if (!firebaseUid) return;

    // Check if already in user contacts
    const alreadyExists = userSavedContacts.some(c => c.contactUid === targetUser.uid);
    if (!alreadyExists) {
      await addContactForUser(firebaseUid, {
        contactUid: targetUser.uid,
        displayName: targetUser.displayName,
        phoneNumber: targetUser.phoneNumber,
        handle: targetUser.handle,
        photoURL: targetUser.photoURL,
        addedAt: Date.now()
      });
    }

    setSelectedContact(targetUser);
    setIsAddingContact(false);
    setContactPhoneOrHandleInput('');
    if (addLog) addLog(`iMessage: Added verified contact ${targetUser.displayName} from Firebase`);
  };

  // Delete Contact & Purge Thread from Firebase
  const handleConfirmDeleteContact = async () => {
    if (!deletingContact || !firebaseUid) return;

    const savedContact = userSavedContacts.find(c => c.contactUid === deletingContact.uid);
    if (savedContact) {
      await deleteContactForUser(firebaseUid, savedContact.id, deletingContact.uid);
    } else {
      // Direct thread purge
      const threadId = getThreadId(firebaseUid, deletingContact.uid);
      markThreadAsReadInFirestore(threadId, firebaseUid);
    }

    if (selectedContact?.uid === deletingContact.uid) {
      setSelectedContact(null);
      setMessages([]);
    }

    setDeletingContact(null);
    if (addLog) addLog(`iMessage: Deleted contact & purged thread from Firebase for ${deletingContact.displayName}`);
  };

  // Create Group Chat Handler
  const handleCreateGroupSubmit = async () => {
    if (!firebaseUid) return;
    setCreateGroupError(null);

    if (!newGroupName.trim()) {
      setCreateGroupError('Please enter a group name.');
      return;
    }

    if (newGroupSelectedMembers.length < 2) {
      setCreateGroupError('Please select at least 2 contacts for the group.');
      return;
    }

    setIsSubmittingGroup(true);
    try {
      const allMembers = [firebaseUid, ...newGroupSelectedMembers];
      const newGroupId = await createGroupInFirestore({
        isGroup: true,
        groupName: newGroupName.trim(),
        groupPhotoURL: newGroupPhoto,
        members: allMembers,
        adminUid: firebaseUid,
        permissions: {
          whoCanChat: allMembers,
          whoCanEdit: 'admin'
        },
        createdAt: Date.now()
      });

      const createdGroup: GroupChat = {
        id: newGroupId,
        isGroup: true,
        groupName: newGroupName.trim(),
        groupPhotoURL: newGroupPhoto,
        members: allMembers,
        adminUid: firebaseUid,
        permissions: {
          whoCanChat: allMembers,
          whoCanEdit: 'admin'
        },
        createdAt: Date.now()
      };

      setIsCreatingGroup(false);
      setNewGroupName('');
      setNewGroupPhoto(null);
      setNewGroupSelectedMembers([]);
      setSelectedGroup(createdGroup);
      setSelectedContact(null);
      if (addLog) addLog(`iMessage: Created group chat "${createdGroup.groupName}"`);
    } catch (err: any) {
      console.error('Error creating group chat:', err);
      setCreateGroupError('Failed to create group. Please try again.');
    } finally {
      setIsSubmittingGroup(false);
    }
  };

  // Group Info Edit Handler
  const handleSaveGroupInfo = async () => {
    if (!selectedGroup) return;
    const canEdit = selectedGroup.adminUid === firebaseUid || selectedGroup.permissions.whoCanEdit === 'all';
    if (!canEdit) return;

    await updateGroupInFirestore(selectedGroup.id, {
      groupName: editGroupName.trim() || selectedGroup.groupName,
      groupPhotoURL: editGroupPhoto
    });
    if (addLog) addLog(`iMessage: Updated group info for "${selectedGroup.groupName}"`);
  };

  // Admin Toggle Member Chat Permission
  const handleToggleMemberChatPermission = async (memberUid: string) => {
    if (!selectedGroup || selectedGroup.adminUid !== firebaseUid) return;

    const currentWhoCanChat = selectedGroup.permissions.whoCanChat || [];
    let updated: string[];
    if (currentWhoCanChat.includes(memberUid)) {
      if (memberUid === selectedGroup.adminUid) return; // Admin always retains chat rights
      updated = currentWhoCanChat.filter(id => id !== memberUid);
    } else {
      updated = [...currentWhoCanChat, memberUid];
    }

    await updateGroupInFirestore(selectedGroup.id, {
      permissions: {
        ...selectedGroup.permissions,
        whoCanChat: updated
      }
    });
  };

  // Admin Master Toggle "Select All" Chat Permission
  const handleToggleSelectAllWhoCanChat = async () => {
    if (!selectedGroup || selectedGroup.adminUid !== firebaseUid) return;

    const allMembers = selectedGroup.members;
    const currentWhoCanChat = selectedGroup.permissions.whoCanChat || [];
    const areAllSelected = allMembers.every(id => currentWhoCanChat.includes(id));

    const updated = areAllSelected ? [selectedGroup.adminUid] : [...allMembers];

    await updateGroupInFirestore(selectedGroup.id, {
      permissions: {
        ...selectedGroup.permissions,
        whoCanChat: updated
      }
    });
  };

  // Admin Toggle Edit Info Permissions ('admin' vs 'all')
  const handleSetWhoCanEditPermission = async (whoCanEdit: 'admin' | 'all') => {
    if (!selectedGroup || selectedGroup.adminUid !== firebaseUid) return;

    await updateGroupInFirestore(selectedGroup.id, {
      permissions: {
        ...selectedGroup.permissions,
        whoCanEdit
      }
    });
  };

  // Send Message to Firestore (Works for 1-on-1 and Group Chats)
  const handleSendMessage = async () => {
    if ((!textInput.trim() && !previewImage) || (!selectedContact && !selectedGroup) || !firebaseUid) return;

    // Enforce group permission
    if (selectedGroup && !selectedGroup.permissions.whoCanChat.includes(firebaseUid)) {
      return;
    }

    setIsSending(true);
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const threadId = selectedGroup 
      ? selectedGroup.id 
      : getThreadId(firebaseUid, selectedContact!.uid);

    const recipientUid = selectedGroup 
      ? selectedGroup.id 
      : selectedContact!.uid;

    const msgData: Omit<ChatMessage, 'id'> = {
      threadId,
      senderUid: firebaseUid,
      recipientUid,
      text: textInput.trim() || undefined,
      image: previewImage || undefined,
      status: 'sent',
      read: false,
      timestamp: timeStr,
      createdAt: Date.now()
    };

    setTextInput('');
    setPreviewImage(null);

    // Write to Firestore
    const newMsgId = await sendMessageToFirestore(msgData);
    setIsSending(false);

    // Transition 1: After 600ms -> 'delivered'
    setTimeout(async () => {
      await updateMessageStatusInFirestore(newMsgId, 'delivered', false);
    }, 600);
  };

  // Delete Individual Message from Firestore (Delete for Everyone if sender, Delete for Me if recipient)
  const handleDeleteMessage = async (msgId: string, msgSenderUid?: string) => {
    if (!firebaseUid) return;
    await deleteMessageFromFirestore(msgId, firebaseUid, msgSenderUid);
    setActiveMessageContextMenu(null);
    if (addLog) addLog("iMessage: Deleted message from Firestore.");
  };

  // File Upload Handlers (serialized & compressed so photos always fit Firestore & stick permanently)
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { serializeImageToPermanentDataUrl } = await import('../lib/permanentPhotoVault');
      const dataUrl = await serializeImageToPermanentDataUrl(file, 900, 0.82);
      setter(dataUrl);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setter(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // PRIVATE CONVERSATION & SAVED CONTACTS LIST ONLY (PRIVACY FIX)
  // Requirement 1: Hide global directory! Only display contacts who are in userSavedContacts OR have an active chat thread with current user.
  const savedContactUids = new Set((userSavedContacts || []).map(c => c.contactUid));

  const threadPartnerUids = new Set<string>();
  (allUserMessages || []).forEach(m => {
    if (m.senderUid && m.senderUid !== firebaseUid) threadPartnerUids.add(m.senderUid);
    if (m.recipientUid && m.recipientUid !== firebaseUid) threadPartnerUids.add(m.recipientUid);
  });

  const allowedContactUids = new Set([...savedContactUids, ...threadPartnerUids]);

  const userConversationsList: UserProfile[] = Array.from(allowedContactUids).map(uid => {
    const reg = registeredUsers.find(u => u && u.uid === uid);
    if (reg) return reg;

    const saved = userSavedContacts.find(c => c.contactUid === uid);
    if (saved) {
      return {
        uid: saved.contactUid,
        displayName: saved.displayName || 'iMessage User',
        phoneNumber: saved.phoneNumber || '',
        handle: saved.handle || '@user',
        photoURL: saved.photoURL || null,
        onlineStatus: 'online',
        createdAt: saved.addedAt || Date.now()
      };
    }

    return {
      uid,
      displayName: 'iMessage User',
      phoneNumber: '',
      handle: '@user',
      onlineStatus: 'online',
      createdAt: Date.now()
    };
  }).filter(u => u.uid !== firebaseUid);

  const activeContacts = userConversationsList.filter(u => {
    const q = (searchQuery || '').toLowerCase();
    const qNormPhone = normalizePhone(searchQuery);
    const name = (u.displayName || '').toLowerCase();
    const phoneNorm = normalizePhone(u.phoneNumber);
    const handle = (u.handle || '').toLowerCase();
    return name.includes(q) || (qNormPhone && phoneNorm.includes(qNormPhone)) || handle.includes(q);
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-zinc-950 text-white font-sans p-6">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-3"></div>
        <p className="text-xs text-zinc-400 font-medium">Connecting to Firebase Firestore...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-zinc-900 text-white font-sans overflow-hidden select-none relative" id="imessage_app_wrapper">
      
      {/* IN-APP FLOATING BANNER NOTIFICATION */}
      <AnimatePresence>
        {activeBanner && (
          <motion.div 
            initial={{ y: -80, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -80, opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            onClick={() => {
              setSelectedContact(activeBanner.sender);
              setSelectedGroup(null);
              setActiveBanner(null);
              setView('chat');
            }}
            className="absolute top-12 left-3 right-3 z-50 bg-zinc-800/95 border border-zinc-700/80 rounded-3xl p-3 shadow-2xl backdrop-blur-xl flex items-center justify-between cursor-pointer hover:bg-zinc-800 transition"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Avatar 
                photoURL={activeBanner.sender.photoURL} 
                name={getContactDisplay(activeBanner.sender).displayName} 
                size="md"
                onClick={() => setViewingAvatar({
                  name: getContactDisplay(activeBanner.sender).displayName,
                  photoURL: activeBanner.sender.photoURL,
                  handle: getContactDisplay(activeBanner.sender).handle
                })}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <h4 className="text-xs font-black text-white truncate">{getContactDisplay(activeBanner.sender).displayName}</h4>
                  <span className="text-[9px] font-semibold text-blue-400 font-mono">{getContactDisplay(activeBanner.sender).handle}</span>
                </div>
                <p className="text-[11px] text-zinc-300 truncate mt-0.5">{activeBanner.preview}</p>
              </div>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); setActiveBanner(null); }}
              className="p-1 hover:bg-zinc-700 rounded-full text-zinc-400 ml-2"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. REGISTRATION VIEW */}
      {view === 'register' && (
        <div className="flex-1 flex flex-col justify-center items-center p-6 pt-14 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black overflow-y-auto">
          <div className="w-full max-w-sm space-y-4 bg-zinc-900/90 p-6 rounded-3xl border border-zinc-800 shadow-2xl backdrop-blur-md">
            
            <div className="text-center space-y-1.5">
              <div className="w-13 h-13 bg-gradient-to-tr from-blue-600 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20">
                <MessageSquare className="w-6 h-6 text-white fill-white/10" />
              </div>
              <h1 className="text-xl font-black tracking-tight text-white">iMessage Profile</h1>
              <p className="text-[11px] text-zinc-400">Register your iMessage profile</p>
            </div>

            {regError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center gap-2 text-rose-400 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{regError}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              {/* Profile Avatar Upload */}
              <div className="flex flex-col items-center justify-center">
                <input 
                  type="file" 
                  ref={regAvatarInputRef}
                  onChange={(e) => handleImageFileChange(e, setRegAvatar)}
                  accept="image/*"
                  className="hidden"
                />
                <div 
                  onClick={() => regAvatarInputRef.current?.click()}
                  className="w-16 h-16 rounded-full border-2 border-blue-500 bg-zinc-800 flex items-center justify-center cursor-pointer relative overflow-hidden group hover:opacity-90 transition shadow-md"
                >
                  {regAvatar ? (
                    <img src={regAvatar} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-zinc-400 group-hover:text-white" />
                  )}
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition text-[9px] font-bold text-white">
                    Upload
                  </div>
                </div>
                <span className="text-[10px] text-zinc-500 mt-1 font-semibold">Tap to set photo</span>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-2.5 text-zinc-500" />
                  <input 
                    type="text" 
                    placeholder="e.g. Sarah Connor"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-2 pl-10 pr-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Country</label>
                <div className="relative">
                  <Globe className="w-4 h-4 absolute left-3.5 top-2.5 text-zinc-500 pointer-events-none" />
                  <select 
                    value={regCountry}
                    onChange={(e) => handleCountryChange(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-2 pl-10 pr-8 text-xs text-white focus:outline-none focus:border-blue-500 appearance-none cursor-pointer"
                  >
                    {COUNTRY_DIAL_CODES.map(c => (
                      <option key={c.name} value={c.name} className="bg-zinc-900 text-white">
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Phone Number (Auto-Generated)</label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 absolute left-3.5 top-2.5 text-zinc-500" />
                  <input 
                    type="text" 
                    value={regPhone}
                    readOnly
                    className="w-full bg-zinc-950/80 border border-zinc-800 rounded-2xl py-2 pl-10 pr-9 text-xs text-blue-400 font-mono font-bold focus:outline-none cursor-default"
                  />
                  <button
                    type="button"
                    onClick={() => handleCountryChange(regCountry)}
                    className="absolute right-2.5 p-1 text-zinc-400 hover:text-blue-400 transition"
                    title="Generate new phone number"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Handle / Username</label>
                <div className="relative">
                  <span className="text-xs font-bold font-mono absolute left-3.5 top-2 text-zinc-500">@</span>
                  <input 
                    type="text" 
                    placeholder="sconnor"
                    value={regHandle}
                    onChange={(e) => setRegHandle(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-2 pl-8 pr-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold rounded-2xl text-xs transition shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 mt-2"
              >
                <ShieldCheck className="w-4 h-4" /> Register your iMessage
              </button>
            </form>

            <div className="pt-2 text-center border-t border-zinc-800/60">
              <p className="text-[10px] text-zinc-500">
                Already registered in Firebase?{' '}
                <button 
                  onClick={() => setView('login')} 
                  className="text-blue-400 font-bold hover:underline"
                >
                  Sign in with phone
                </button>
              </p>
            </div>

          </div>
        </div>
      )}

      {/* 2. LOGIN VIEW */}
      {view === 'login' && (
        <div className="flex-1 flex flex-col justify-center items-center p-6 pt-14 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black overflow-y-auto">
          <div className="w-full max-w-sm space-y-4 bg-zinc-900/90 p-6 rounded-3xl border border-zinc-800 shadow-2xl backdrop-blur-md">
            
            <div className="text-center space-y-1.5">
              <div className="w-13 h-13 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-blue-600/20">
                <MessageSquare className="w-6 h-6 text-white fill-white/10" />
              </div>
              <h1 className="text-xl font-black tracking-tight text-white">Sign In to iMessage</h1>
              <p className="text-[11px] text-zinc-400">Sync with registered phone number in Firebase.</p>
            </div>

            {loginError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-center gap-2 text-rose-400 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Registered Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-2.5 text-zinc-500" />
                  <input 
                    type="text" 
                    placeholder="e.g. +1 (202) 555-0199"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-2 pl-10 pr-3 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white font-bold rounded-2xl text-xs transition shadow-lg shadow-blue-600/30"
              >
                Sign In
              </button>
            </form>

            <div className="pt-2 text-center border-t border-zinc-800/60">
              <button 
                onClick={() => setView('register')}
                className="text-[10px] text-zinc-400 hover:text-blue-400 font-semibold underline"
              >
                Create new Firebase profile
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 3. SETTINGS VIEW */}
      {view === 'settings' && userProfile && (
        <div className="flex-1 flex flex-col bg-zinc-950 p-4 pt-12 space-y-4 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <button 
              onClick={() => setView('chat')}
              className="flex items-center gap-1 text-xs text-blue-400 font-bold hover:text-blue-300"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Chat
            </button>
            <h2 className="text-xs font-black text-white uppercase tracking-wider">Firebase iMessage Settings</h2>
            <div className="w-10"></div>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar 
                  photoURL={userProfile.photoURL} 
                  name={userProfile.displayName} 
                  size="lg"
                  showBorder={true}
                  onClick={() => setViewingAvatar({
                    name: userProfile.displayName,
                    photoURL: userProfile.photoURL,
                    handle: userProfile.handle
                  })}
                />
                <div>
                  <h3 className="font-bold text-sm text-white">{userProfile.displayName}</h3>
                  <p className="text-xs text-zinc-400 font-mono">{userProfile.handle}</p>
                </div>
              </div>

              <button
                onClick={handleOpenEditProfile}
                className="px-3 py-1.5 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-400 font-bold rounded-xl text-xs flex items-center gap-1 transition"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
            </div>

            <div className="space-y-2 pt-3 border-t border-zinc-800 text-xs">
              <div className="flex justify-between py-1 border-b border-zinc-800/50">
                <span className="text-zinc-500 font-semibold">Phone Number:</span>
                <span className="text-white font-mono font-bold">{userProfile.phoneNumber}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800/50">
                <span className="text-zinc-500 font-semibold">Firebase Sync:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Firestore Active
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-800/50">
                <span className="text-zinc-500 font-semibold">Registered Accounts:</span>
                <span className="text-blue-400 font-mono font-bold">{registeredUsers.length} users</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-500 font-semibold">Joined Groups:</span>
                <span className="text-purple-400 font-mono font-bold">{userGroups.length} groups</span>
              </div>
            </div>
          </div>

          {/* Notifications Settings Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-600/20 text-blue-400 rounded-2xl border border-blue-500/30">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">All Notifications</h3>
                  <p className="text-[11px] text-zinc-400">Enable or disable all in-app banners & sound alerts</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleToggleGlobalNotifications(userProfile.globalNotifications === false ? true : false)}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${
                  userProfile.globalNotifications !== false ? 'bg-blue-600 justify-end' : 'bg-zinc-800 justify-start'
                }`}
              >
                <motion.div 
                  layout 
                  className="w-4 h-4 rounded-full bg-white shadow-md"
                />
              </button>
            </div>

            {muteError && (
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-400 text-xs font-bold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{muteError}</span>
              </div>
            )}

            <div className="pt-2 border-t border-zinc-800/60 flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-semibold">Muted Conversations:</span>
              <span className="text-zinc-300 font-mono font-bold">
                {userProfile.mutedThreadIds?.length || 0} chats muted
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              setUserProfile(null);
              setSelectedContact(null);
              setSelectedGroup(null);
              setView('register');
            }}
            className="w-full py-3 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-400 font-bold rounded-2xl text-xs transition flex items-center justify-center gap-2 mt-auto"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      )}

      {/* 4. CHAT VIEW */}
      {view === 'chat' && userProfile && (
        <div className="flex-1 flex flex-col h-full overflow-hidden bg-zinc-950">
          
          {/* Top Header Bar */}
          <div className="px-3 pb-3 pt-12 bg-zinc-900 border-b border-zinc-800 flex justify-between items-center shrink-0">
            {(selectedContact || selectedGroup) ? (
              <button 
                onClick={() => {
                  setSelectedContact(null);
                  setSelectedGroup(null);
                }}
                className="flex items-center gap-1 text-xs text-blue-400 font-bold hover:text-blue-300"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Chats
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <Avatar 
                  photoURL={userProfile.photoURL} 
                  name={userProfile.displayName} 
                  size="sm"
                  onClick={() => setViewingAvatar({
                    name: userProfile.displayName,
                    photoURL: userProfile.photoURL,
                    handle: userProfile.handle
                  })}
                />
                <div>
                  <h2 className="text-xs font-black text-white leading-none flex items-center gap-1">
                    iMessage <span className="text-[9px] text-zinc-400 font-mono">({userProfile.handle})</span>
                  </h2>
                  <p className="text-[9px] text-emerald-400 font-mono mt-0.5 flex items-center gap-1">
                    <Circle className="w-1.5 h-1.5 fill-emerald-400" /> Firebase Connected
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              {!selectedContact && !selectedGroup && (
                <>
                  <button
                    onClick={() => setIsCreatingGroup(true)}
                    className="p-1.5 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 rounded-xl text-xs font-bold transition flex items-center gap-1"
                    title="New Group Chat"
                  >
                    <Users className="w-3.5 h-3.5" /> <span className="hidden sm:inline">New Group</span>
                  </button>

                  <button
                    onClick={() => setIsAddingContact(true)}
                    className="p-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1"
                    title="Add Verified Contact"
                  >
                    <Plus className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Add Contact</span>
                  </button>
                </>
              )}

              <button
                onClick={() => setView('settings')}
                className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* MAIN CONTENT AREA */}
          {(selectedContact || selectedGroup) ? (
            /* ACTIVE CONVERSATION SCREEN (1-on-1 or Group) */
            <div className="flex-1 flex flex-col overflow-hidden bg-zinc-950 relative">
              
              {/* Active Sub-Header */}
              <div className="p-2.5 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between shrink-0">
                {selectedGroup ? (
                  /* Group Sub-Header */
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2.5">
                      <Avatar 
                        photoURL={selectedGroup.groupPhotoURL} 
                        name={selectedGroup.groupName} 
                        size="md"
                        showBorder={true}
                        onClick={() => setViewingAvatar({
                          name: selectedGroup.groupName,
                          photoURL: selectedGroup.groupPhotoURL,
                          handle: `Group • ${selectedGroup.members.length} members`
                        })}
                      />
                      <div>
                        <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                          {selectedGroup.groupName}
                          <span className="text-[9px] bg-purple-600/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded-full font-mono">Group</span>
                        </h3>
                        <p className="text-[9px] text-zinc-400 font-mono">
                          {selectedGroup.members.length} members {selectedGroup.adminUid === firebaseUid && '• (Admin)'}
                        </p>
                      </div>
                    </div>

                    <button 
                      onClick={() => setIsGroupSettingsOpen(true)}
                      className="p-2 bg-zinc-800 hover:bg-zinc-700 text-purple-300 rounded-xl transition flex items-center gap-1 text-xs font-bold"
                      title="Group Settings"
                    >
                      <Sliders className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Settings</span>
                    </button>
                  </div>
                ) : (
                  /* 1-on-1 Sub-Header */
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2.5">
                      <Avatar 
                        photoURL={selectedContact!.photoURL} 
                        name={getContactDisplay(selectedContact!).displayName} 
                        size="md"
                        onClick={() => setViewingAvatar({
                          name: getContactDisplay(selectedContact!).displayName,
                          photoURL: selectedContact!.photoURL,
                          handle: getContactDisplay(selectedContact!).handle
                        })}
                      />
                      <div>
                        <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                          {getContactDisplay(selectedContact!).displayName}
                          <span className="text-[9px] text-zinc-400 font-mono font-normal">{getContactDisplay(selectedContact!).handle}</span>
                        </h3>
                        <p className="text-[9px] font-mono flex items-center gap-1">
                          {selectedContact!.onlineStatus === 'online' ? (
                            <span className="text-emerald-400 font-medium flex items-center gap-1">
                              <Circle className="w-1.5 h-1.5 fill-emerald-400" /> Online
                            </span>
                          ) : (
                            <span className="text-zinc-400 font-medium flex items-center gap-1">
                              <Circle className="w-1.5 h-1.5 fill-zinc-500" /> last seen recently
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {selectedContact && (() => {
                        const threadId = getThreadId(firebaseUid!, selectedContact.uid);
                        const isMuted = Array.isArray(userProfile?.mutedThreadIds) && userProfile.mutedThreadIds.includes(threadId);
                        return (
                          <button 
                            type="button"
                            onClick={() => handleToggleMuteThread(threadId)}
                            className={`px-2.5 py-1.5 rounded-xl transition flex items-center gap-1 text-[11px] font-bold border ${
                              isMuted
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                : 'bg-zinc-800 text-zinc-300 hover:text-white border-zinc-700/60'
                            }`}
                            title={isMuted ? "Unmute Notifications" : "Mute Notifications"}
                          >
                            {isMuted ? (
                              <>
                                <BellOff className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Muted</span>
                              </>
                            ) : (
                              <>
                                <Bell className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Mute</span>
                              </>
                            )}
                          </button>
                        );
                      })()}

                      <button 
                        onClick={() => setDeletingContact(selectedContact)}
                        className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl transition border border-rose-500/20"
                        title="Delete Contact & Chat History"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Message History List */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center py-12 text-zinc-500 text-xs">
                    No messages yet in this thread. Send an iMessage to get started!
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {messages
                    .filter(msg => !msg.deletedBy || !msg.deletedBy.includes(firebaseUid || ''))
                    .map(msg => {
                    const isUser = msg.senderUid === firebaseUid;
                    const showMenu = activeMessageContextMenu === msg.id;
                    const senderProfile = registeredUsers.find(u => u.uid === msg.senderUid);
                    const senderName = senderProfile ? getContactDisplay(senderProfile).displayName : 'Member';

                    return (
                      <motion.div 
                        key={msg.id}
                        initial={{ opacity: 0, y: 16, x: isUser ? 20 : -20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                        transition={{ type: 'spring', stiffness: 400, damping: 28, mass: 0.85 }}
                        className={`flex flex-col max-w-[82%] relative group ${isUser ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                      >
                        {/* Sender label for Group chats */}
                        {selectedGroup && !isUser && (
                          <span className="text-[9px] font-bold text-zinc-400 mb-0.5 ml-1">
                            {senderName}
                          </span>
                        )}

                        <div className="flex items-end gap-1.5 w-full">
                          {/* Avatar bubble for recipient messages */}
                          {selectedGroup && !isUser && (
                            <Avatar 
                              photoURL={senderProfile?.photoURL} 
                              name={senderName} 
                              size="xs"
                              onClick={() => setViewingAvatar({
                                name: senderName,
                                photoURL: senderProfile?.photoURL,
                                handle: senderProfile?.handle || '@user'
                              })}
                            />
                          )}

                          <div 
                            onContextMenu={(e) => { e.preventDefault(); setActiveMessageContextMenu(showMenu ? null : msg.id); }}
                            className={`p-3 rounded-2xl text-xs leading-relaxed relative flex-1 ${
                              isUser 
                                ? 'bg-blue-600 text-white rounded-br-none shadow-md shadow-blue-600/10' 
                                : 'bg-zinc-800 text-zinc-100 rounded-bl-none border border-zinc-700/50'
                            }`}
                          >
                            {msg.image && (
                              <img 
                                src={msg.image} 
                                alt="Attachment" 
                                onClick={() => setExpandedImage(msg.image || null)}
                                className="rounded-xl mb-2 max-h-48 w-full object-cover cursor-pointer hover:opacity-95 transition"
                              />
                            )}
                            {msg.text && (
                              <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                            )}

                            <button 
                              onClick={(e) => { e.stopPropagation(); setActiveMessageContextMenu(showMenu ? null : msg.id); }}
                              className="opacity-0 group-hover:opacity-100 transition absolute top-1 right-1 p-1 text-zinc-300 hover:text-white rounded-full bg-black/30"
                              title="Options"
                            >
                              <MoreVertical className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        {/* Popover Menu */}
                        {showMenu && (
                          <div className={`absolute z-30 top-full mt-1 bg-zinc-800 border border-zinc-700 rounded-xl p-1 shadow-xl flex items-center gap-1 ${isUser ? 'right-0' : 'left-0'}`}>
                            <button
                              onClick={() => handleDeleteMessage(msg.id, msg.senderUid)}
                              className="px-2.5 py-1 text-[10px] font-bold text-rose-400 hover:bg-rose-500/20 rounded-lg flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" /> {isUser ? 'Delete for Everyone' : 'Delete for Me'}
                            </button>
                          </div>
                        )}

                        {/* Timestamp & Ticks */}
                        <div className="flex items-center gap-1 text-[8.5px] text-zinc-500 font-mono mt-1 px-1">
                          <span>{msg.timestamp}</span>
                          {isUser && (
                            <span className="flex items-center ml-0.5" title={`Status: ${msg.status}`}>
                              {msg.status === 'read' ? (
                                <CheckCheck className="w-3.5 h-3.5 text-emerald-400 stroke-[2.5]" />
                              ) : msg.status === 'delivered' ? (
                                <CheckCheck className="w-3.5 h-3.5 text-zinc-400 stroke-[2]" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-zinc-400 stroke-[2]" />
                              )}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                <div ref={messagesEndRef} />
              </div>

              {/* Image Preview Thumbnail before sending */}
              {previewImage && (
                <div className="px-3 py-2 bg-zinc-900 border-t border-zinc-800 flex items-center justify-between shrink-0">
                  <div className="flex items-center gap-2">
                    <img src={previewImage} alt="Preview" className="w-10 h-10 rounded-lg object-cover border border-zinc-700" />
                    <span className="text-[10px] text-zinc-300 font-medium">Photo attached</span>
                  </div>
                  <button 
                    onClick={() => setPreviewImage(null)}
                    className="text-xs text-rose-400 hover:text-rose-300 font-bold px-2 py-1"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* MESSAGE INPUT BAR */}
              <div className="p-3 pb-8 md:pb-6 bg-zinc-900 border-t border-zinc-800 flex items-center gap-2 shrink-0">
                {selectedGroup && !selectedGroup.permissions.whoCanChat.includes(firebaseUid) ? (
                  <div className="w-full py-2.5 px-4 bg-zinc-950 border border-zinc-800/80 rounded-full text-xs text-zinc-500 font-semibold text-center italic flex items-center justify-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-zinc-500" /> Only approved members can send messages.
                  </div>
                ) : (
                  <>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={(e) => handleImageFileChange(e, setPreviewImage)} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 bg-zinc-800 hover:bg-zinc-700 text-blue-400 rounded-full transition shrink-0"
                      title="Attach Photo"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>

                    <input 
                      type="text" 
                      placeholder="iMessage"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-full px-4 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                    />

                    <button
                      onClick={handleSendMessage}
                      disabled={(!textInput.trim() && !previewImage) || isSending}
                      className="p-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-full transition shrink-0 active:scale-90"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>

            </div>
          ) : (
            /* CONTACTS & CHATS LIST SCREEN */
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              
              {/* Search Bar */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-zinc-500" />
                <input 
                  type="text" 
                  placeholder="Search contacts or group chats..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl py-1.5 pl-9 pr-3 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Group Chats Section */}
              {userGroups.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center justify-between px-1">
                    <span className="flex items-center gap-1.5 text-purple-400">
                      <Users className="w-3.5 h-3.5" /> Group Chats ({userGroups.length})
                    </span>
                    <button 
                      onClick={() => setIsCreatingGroup(true)}
                      className="text-[10px] text-purple-400 hover:underline font-bold"
                    >
                      + New Group
                    </button>
                  </div>

                  {userGroups
                    .filter(g => g.groupName.toLowerCase().includes((searchQuery || '').toLowerCase()))
                    .map(group => {
                      const unread = getUnreadCountForGroup(group.id);

                      return (
                        <div
                          key={group.id}
                          onClick={() => {
                            setSelectedGroup(group);
                            setSelectedContact(null);
                          }}
                          className="p-3 bg-purple-950/20 hover:bg-purple-900/30 border border-purple-800/40 rounded-2xl cursor-pointer transition flex items-center justify-between group relative"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <Avatar 
                              photoURL={group.groupPhotoURL} 
                              name={group.groupName} 
                              size="md"
                              showBorder={true}
                              onClick={() => setViewingAvatar({
                                name: group.groupName,
                                photoURL: group.groupPhotoURL,
                                handle: `Group • ${group.members.length} members`
                              })}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="text-xs font-bold text-white truncate">{group.groupName}</h4>
                                <span className="text-[9px] bg-purple-600/30 text-purple-300 font-mono px-1.5 py-0.2 rounded-full">Group</span>
                                {Array.isArray(userProfile?.mutedThreadIds) && userProfile.mutedThreadIds.includes(group.id) && (
                                  <BellOff className="w-3 h-3 text-rose-400 shrink-0" title="Muted" />
                                )}
                              </div>
                              <p className="text-[10px] text-zinc-400 font-mono truncate">
                                {group.members.length} members {group.adminUid === firebaseUid && '• Admin'}
                              </p>
                            </div>
                          </div>

                          {unread > 0 && (
                            <span className="bg-rose-500 text-white rounded-full text-[10px] font-bold px-2 py-0.5 min-w-[20px] text-center shadow-md animate-pulse">
                              {unread}
                            </span>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}

              {/* 1-on-1 Conversations & Saved Contacts Section */}
              <div className="space-y-2">
                <div className="flex justify-between items-center px-1 pt-1">
                  <div className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Direct Messages ({activeContacts.length})
                  </div>
                </div>

                {activeContacts.length === 0 ? (
                  <div className="p-6 text-center text-zinc-500 text-xs bg-zinc-900/50 rounded-2xl border border-zinc-800/80">
                    No active conversations or saved contacts yet. Tap "+ Add Contact" to start chatting!
                  </div>
                ) : (
                  activeContacts.map(c => {
                    const unread = getUnreadCountForContact(c.uid);
                    const cDisplay = getContactDisplay(c);

                    return (
                      <div
                        key={c.uid}
                        onClick={() => {
                          setSelectedContact(c);
                          setSelectedGroup(null);
                        }}
                        className="p-3 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800/80 rounded-2xl cursor-pointer transition flex items-center justify-between group relative"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Avatar 
                            photoURL={c.photoURL} 
                            name={cDisplay.displayName} 
                            size="md"
                            onClick={() => setViewingAvatar({
                              name: cDisplay.displayName,
                              photoURL: c.photoURL,
                              handle: cDisplay.handle
                            })}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold text-white truncate">{cDisplay.displayName}</h4>
                              <span className="text-[9px] text-zinc-500 font-mono truncate">{cDisplay.handle}</span>
                              {firebaseUid && Array.isArray(userProfile?.mutedThreadIds) && userProfile.mutedThreadIds.includes(getThreadId(firebaseUid, c.uid)) && (
                                <BellOff className="w-3 h-3 text-rose-400 shrink-0" title="Muted" />
                              )}
                            </div>
                            <p className="text-[10px] text-zinc-400 font-mono truncate">{c.phoneNumber}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {unread > 0 && (
                            <span className="bg-rose-500 text-white rounded-full text-[10px] font-bold px-2 py-0.5 min-w-[20px] text-center shadow-md animate-pulse">
                              {unread}
                            </span>
                          )}

                          <button 
                            onClick={(e) => { e.stopPropagation(); setDeletingContact(c); }}
                            className="p-1.5 opacity-0 group-hover:opacity-100 hover:bg-rose-500/20 text-rose-400 rounded-xl transition"
                            title="Delete Contact"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

            </div>
          )}

        </div>
      )}

      {/* MODAL: CREATE GROUP CHAT */}
      <AnimatePresence>
        {isCreatingGroup && (
          <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] flex flex-col"
            >
              <div className="flex justify-between items-center border-b border-zinc-800 pb-2.5 shrink-0">
                <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-purple-400" /> Create New Group Chat
                </h3>
                <button onClick={() => setIsCreatingGroup(false)} className="text-zinc-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {createGroupError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-400 text-xs font-bold shrink-0">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{createGroupError}</span>
                </div>
              )}

              <div className="space-y-4 overflow-y-auto pr-1 flex-1">
                {/* Photo Upload */}
                <div className="flex flex-col items-center justify-center">
                  <input 
                    type="file" 
                    ref={newGroupPhotoInputRef}
                    onChange={(e) => handleImageFileChange(e, setNewGroupPhoto)}
                    accept="image/*"
                    className="hidden"
                  />
                  <div 
                    onClick={() => newGroupPhotoInputRef.current?.click()}
                    className="w-16 h-16 rounded-full border-2 border-purple-500 bg-zinc-800 flex items-center justify-center cursor-pointer relative overflow-hidden group hover:opacity-90 transition shadow-md"
                  >
                    {newGroupPhoto ? (
                      <img src={newGroupPhoto} alt="Group" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-6 h-6 text-purple-400 group-hover:text-white" />
                    )}
                  </div>
                  <span className="text-[10px] text-zinc-500 mt-1 font-semibold">Group Icon (Optional)</span>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">Group Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Project Team, Family Chat"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1 uppercase tracking-wider">
                    Select Members (Min 2 required)
                  </label>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto bg-zinc-950 border border-zinc-800/80 rounded-xl p-2">
                    {userConversationsList.length === 0 ? (
                      <p className="text-[10px] text-zinc-500 text-center py-4">No contacts available to invite.</p>
                    ) : (
                      userConversationsList.map(contact => {
                        const isSelected = newGroupSelectedMembers.includes(contact.uid);
                        const cDisplay = getContactDisplay(contact);

                        return (
                          <div 
                            key={contact.uid}
                            onClick={() => {
                              if (isSelected) {
                                setNewGroupSelectedMembers(prev => prev.filter(id => id !== contact.uid));
                              } else {
                                setNewGroupSelectedMembers(prev => [...prev, contact.uid]);
                              }
                            }}
                            className={`p-2 rounded-xl flex items-center justify-between cursor-pointer transition ${isSelected ? 'bg-purple-600/20 border border-purple-500/40' : 'hover:bg-zinc-900 border border-transparent'}`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar photoURL={contact.photoURL} name={cDisplay.displayName} size="xs" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{cDisplay.displayName}</p>
                                <p className="text-[9px] text-zinc-500 font-mono truncate">{cDisplay.handle}</p>
                              </div>
                            </div>
                            <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition ${isSelected ? 'bg-purple-600 border-purple-500 text-white' : 'border-zinc-700'}`}>
                              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCreatingGroup(false)}
                  className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCreateGroupSubmit}
                  disabled={isSubmittingGroup}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-md shadow-purple-600/30"
                >
                  {isSubmittingGroup ? 'Creating...' : 'Create Group'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: GROUP SETTINGS & ADMIN CONTROLS */}
      <AnimatePresence>
        {isGroupSettingsOpen && selectedGroup && (
          <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] flex flex-col"
            >
              <div className="flex justify-between items-center border-b border-zinc-800 pb-2.5 shrink-0">
                <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-purple-400" /> Group Settings & Admin Controls
                </h3>
                <button onClick={() => setIsGroupSettingsOpen(false)} className="text-zinc-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto pr-1 flex-1">
                {/* Group Photo & Name Edit */}
                <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800/80 space-y-3">
                  <div className="flex items-center gap-3">
                    <input 
                      type="file" 
                      ref={groupPhotoInputRef}
                      onChange={(e) => handleImageFileChange(e, setEditGroupPhoto)}
                      accept="image/*"
                      className="hidden"
                    />
                    <Avatar 
                      photoURL={editGroupPhoto} 
                      name={editGroupName || selectedGroup.groupName} 
                      size="lg"
                      showBorder={true}
                      onClick={() => (selectedGroup.adminUid === firebaseUid || selectedGroup.permissions.whoCanEdit === 'all') && groupPhotoInputRef.current?.click()}
                    />
                    <div className="flex-1 min-w-0">
                      <label className="text-[9px] font-bold text-zinc-400 block mb-0.5 uppercase tracking-wider">Group Name</label>
                      <input 
                        type="text" 
                        value={editGroupName}
                        onChange={(e) => setEditGroupName(e.target.value)}
                        disabled={selectedGroup.adminUid !== firebaseUid && selectedGroup.permissions.whoCanEdit !== 'all'}
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-purple-500 disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {(selectedGroup.adminUid === firebaseUid || selectedGroup.permissions.whoCanEdit === 'all') && (
                    <button
                      onClick={handleSaveGroupInfo}
                      className="w-full py-1.5 bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 font-bold rounded-xl text-xs transition"
                    >
                      Save Group Info
                    </button>
                  )}
                </div>

                {/* Mute Group Notifications Switch */}
                <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {Array.isArray(userProfile?.mutedThreadIds) && userProfile.mutedThreadIds.includes(selectedGroup.id) ? (
                        <BellOff className="w-4 h-4 text-rose-400" />
                      ) : (
                        <Bell className="w-4 h-4 text-purple-400" />
                      )}
                      <div>
                        <h4 className="text-xs font-bold text-white">Mute Group Notifications</h4>
                        <p className="text-[10px] text-zinc-400">Silence alerts for messages in this group</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleMuteThread(selectedGroup.id)}
                      className={`w-10 h-5 flex items-center rounded-full p-0.5 transition-colors ${
                        Array.isArray(userProfile?.mutedThreadIds) && userProfile.mutedThreadIds.includes(selectedGroup.id)
                          ? 'bg-rose-500 justify-end'
                          : 'bg-zinc-800 justify-start'
                      }`}
                    >
                      <motion.div 
                        layout 
                        className="w-4 h-4 rounded-full bg-white shadow-md"
                      />
                    </button>
                  </div>
                </div>

                {/* Who Can Send Messages Permissions (Admin Only Toggles) */}
                <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800/80 space-y-2">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                      <MessageSquare className="w-3.5 h-3.5 text-purple-400" /> Who Can Send Messages
                    </div>
                    {selectedGroup.adminUid === firebaseUid && (
                      <button 
                        onClick={handleToggleSelectAllWhoCanChat}
                        className="text-[10px] font-bold text-purple-400 hover:underline"
                      >
                        Select All
                      </button>
                    )}
                  </div>

                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {selectedGroup.members.map(memberUid => {
                      const memberProfile = registeredUsers.find(u => u.uid === memberUid);
                      const mDisplay = memberProfile ? getContactDisplay(memberProfile).displayName : (memberUid === firebaseUid ? 'You' : 'Member');
                      const canChat = selectedGroup.permissions.whoCanChat.includes(memberUid);
                      const isAdmin = memberUid === selectedGroup.adminUid;

                      return (
                        <div 
                          key={memberUid}
                          className="flex items-center justify-between p-1.5 rounded-xl bg-zinc-900/60 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Avatar photoURL={memberProfile?.photoURL} name={mDisplay} size="xs" />
                            <span className="text-white font-semibold truncate">{mDisplay} {memberUid === firebaseUid && '(You)'}</span>
                            {isAdmin && <span className="text-[9px] bg-purple-600/30 text-purple-300 px-1.5 py-0.2 rounded-full font-mono">Admin</span>}
                          </div>

                          {selectedGroup.adminUid === firebaseUid ? (
                            <button
                              onClick={() => handleToggleMemberChatPermission(memberUid)}
                              disabled={isAdmin}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition ${canChat ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'} ${isAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              {canChat ? 'Allowed' : 'Blocked'}
                            </button>
                          ) : (
                            <span className={`text-[10px] font-bold ${canChat ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {canChat ? 'Allowed' : 'Blocked'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Who Can Edit Info Permission (Admin Only Switcher) */}
                <div className="bg-zinc-950 p-3 rounded-2xl border border-zinc-800/80 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white border-b border-zinc-800 pb-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-400" /> Who Can Edit Group Info
                  </div>

                  {selectedGroup.adminUid === firebaseUid ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => handleSetWhoCanEditPermission('admin')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${selectedGroup.permissions.whoCanEdit === 'admin' ? 'bg-purple-600 border-purple-500 text-white shadow-md' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'}`}
                      >
                        Admin Only
                      </button>
                      <button
                        onClick={() => handleSetWhoCanEditPermission('all')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${selectedGroup.permissions.whoCanEdit === 'all' ? 'bg-purple-600 border-purple-500 text-white shadow-md' : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'}`}
                      >
                        Everybody
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-400 pt-1 font-mono">
                      Current setting: <span className="text-purple-300 font-bold capitalize">{selectedGroup.permissions.whoCanEdit === 'admin' ? 'Admin Only' : 'Everybody'}</span>
                    </div>
                  )}
                </div>

              </div>

              <div className="flex justify-end pt-2 border-t border-zinc-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsGroupSettingsOpen(false)}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: PROFILE PICTURE LIGHTBOX VIEWER */}
      <AnimatePresence>
        {viewingAvatar && (
          <div 
            onClick={() => setViewingAvatar(null)}
            className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 max-w-xs w-full text-center space-y-4 shadow-2xl relative"
            >
              <button 
                onClick={() => setViewingAvatar(null)}
                className="absolute top-3 right-3 p-1.5 text-zinc-400 hover:text-white bg-zinc-800 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex flex-col items-center justify-center pt-2">
                <Avatar 
                  photoURL={viewingAvatar.photoURL} 
                  name={viewingAvatar.name} 
                  size="2xl"
                  showBorder={true}
                  className="shadow-2xl shadow-blue-500/20"
                />
              </div>

              <div>
                <h3 className="text-base font-black text-white">{viewingAvatar.name}</h3>
                {viewingAvatar.handle && (
                  <p className="text-xs font-mono text-purple-400 mt-0.5">{viewingAvatar.handle}</p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: ADD REGISTERED CONTACT */}
      <AnimatePresence>
        {isAddingContact && (
          <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                <h3 className="text-xs font-black text-white flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-blue-400" /> Add Verified iMessage Contact
                </h3>
                <button onClick={() => setIsAddingContact(false)} className="text-zinc-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-[10px] text-zinc-400">
                Enter phone number or handle. The system will verify if an account exists in Firebase.
              </p>

              {addContactError && (
                <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-400 text-[11px] font-bold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{addContactError}</span>
                </div>
              )}

              <form onSubmit={handleAddContactSubmit} className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">Phone Number or Handle</label>
                  <input 
                    type="text" 
                    placeholder="e.g. +1 (202) 555-0199 or @sconnor"
                    value={contactPhoneOrHandleInput}
                    onChange={(e) => setContactPhoneOrHandleInput(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsAddingContact(false)}
                    className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30"
                  >
                    Verify & Add
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: EDIT PROFILE */}
      <AnimatePresence>
        {isEditingProfile && (
          <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                <h3 className="text-xs font-black text-white">Edit iMessage Profile</h3>
                <button onClick={() => setIsEditingProfile(false)} className="text-zinc-500 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Photo Upload */}
              <div className="flex flex-col items-center justify-center">
                <input 
                  type="file" 
                  ref={editAvatarInputRef}
                  onChange={(e) => handleImageFileChange(e, setEditAvatarUrl)}
                  accept="image/*"
                  className="hidden"
                />
                <div 
                  onClick={() => editAvatarInputRef.current?.click()}
                  className="w-16 h-16 rounded-full border-2 border-blue-500 bg-zinc-800 flex items-center justify-center cursor-pointer relative overflow-hidden group hover:opacity-90 transition shadow-md"
                >
                  {editAvatarUrl ? (
                    <img src={editAvatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-6 h-6 text-zinc-400 group-hover:text-white" />
                  )}
                </div>
                <span className="text-[10px] text-zinc-500 mt-1 font-semibold">Change Profile Picture</span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">Display Name</label>
                  <input 
                    type="text" 
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">Handle</label>
                  <input 
                    type="text" 
                    value={editHandle}
                    onChange={(e) => setEditHandle(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 block mb-1">Phone Number</label>
                  <input 
                    type="text" 
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleProfileSave}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/30"
                >
                  Save Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: CONFIRM DELETE CONTACT */}
      <AnimatePresence>
        {deletingContact && (
          <div className="absolute inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-3xl p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-rose-400">
                <Trash2 className="w-5 h-5" />
                <h3 className="text-xs font-black text-white">Delete Contact & Chat History</h3>
              </div>

              <p className="text-[11px] text-zinc-300 leading-relaxed">
                Are you sure you want to delete <span className="font-bold text-white">{deletingContact.displayName}</span>? This will permanently purge the conversation thread from Firebase.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setDeletingContact(null)}
                  className="px-3 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDeleteContact}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/30"
                >
                  Delete Contact
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: EXPANDED IMAGE VIEW */}
      <AnimatePresence>
        {expandedImage && (
          <div 
            onClick={() => setExpandedImage(null)}
            className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              className="max-w-full max-h-full relative"
            >
              <img src={expandedImage} alt="Expanded Attachment" className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl border border-zinc-800" />
              <button 
                onClick={() => setExpandedImage(null)}
                className="absolute -top-3 -right-3 p-2 bg-zinc-800 text-white rounded-full border border-zinc-700 shadow-xl"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
