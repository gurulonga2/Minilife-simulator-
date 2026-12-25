import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCheck,
  ChevronDown,
  MessageSquarePlus,
  MoreVertical,
  Phone,
  RefreshCw,
  Search,
  Send,
  Settings,
  Smile,
  Store,
  UserPlus,
  Users,
  Video,
  X,
  LogOut,
  Paperclip,
  CalendarPlus,
  CircleDot,
} from 'lucide-react';
import { COUNTRY_PHONE_LIST, normalizePhoneDigits } from '../lib/phoneNumbers';
import { getDevicePhoneNumbers } from '../lib/lifeProfile';
import { deliverWhatsappVerificationSms } from '../lib/smsInbox';
import { compressImageFileToDataUrl } from '../lib/facebookDb';
import { getSimulatedTime } from '../lib/time';
import {
  WA_EVENT,
  WhatsappChat,
  WhatsappContact,
  WhatsappMessage,
  WhatsappOnboardingDraft,
  WhatsappUser,
  buildWaChatId,
  findWaUserByPhone,
  getActiveWaPhone,
  markWaChatRead,
  readWaContacts,
  readWaOnboardingDraft,
  registerOrUpdateWaUser,
  saveWaContact,
  saveWaOnboardingDraft,
  sendWaMessage,
  setActiveWaPhone,
  subscribeToWaChats,
  subscribeToWaMessages,
  subscribeToWaUser,
} from '../lib/whatsappCloud';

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
You can update your profile name, photo, and saved contacts at any time from inside WhatsApp.`;

const PRIVACY_CONTENT = `WhatsApp Privacy Policy

1. Information We Collect
When you register for WhatsApp, we store your verified phone number, display name, profile photo (if added), and About status so contacts can recognize and message you.

2. Messages & Contacts
Your chats are synced securely to the cloud using your phone number. Contacts you save remain local to your account and help display familiar names inside chats.

3. Safety & Control
Never share your 6-digit SMS verification code with anyone. You can log out or update your profile photo and display name at any time inside Settings.`;

function WaAvatar({
  photoUrl,
  label,
  size = 'md',
}: {
  photoUrl?: string | null;
  label?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const dim =
    size === 'sm'
      ? 'w-9 h-9 text-xs'
      : size === 'lg'
        ? 'w-14 h-14 text-lg'
        : size === 'xl'
          ? 'w-24 h-24 text-2xl'
          : 'w-11 h-11 text-sm';

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={label || 'Avatar'}
        className={`${dim} rounded-full object-cover shrink-0 bg-[#2a3942]`}
      />
    );
  }
  const initial = (label || '').trim().replace(/^~\s*/, '').charAt(0).toUpperCase();
  return (
    <div
      className={`${dim} rounded-full bg-[#364147] text-[#cbd5e1] flex items-center justify-center font-semibold shrink-0`}
    >
      {initial && /[A-Za-z0-9]/.test(initial) ? (
        initial
      ) : (
        <svg viewBox="0 0 24 24" className="w-[62%] h-[62%] fill-[#8696a0]">
          <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
        </svg>
      )}
    </div>
  );
}

export const WhatsAppApp: React.FC<WhatsAppAppProps> = () => {
  const [activePhone, setActivePhone] = useState<string | null>(() => getActiveWaPhone());
  const [draft, setDraft] = useState<WhatsappOnboardingDraft>(() => readWaOnboardingDraft());
  const [me, setMe] = useState<WhatsappUser | null>(null);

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

  // Main app states
  const [tab, setTab] = useState<'chats' | 'calls' | 'updates' | 'tools'>('chats');
  const [chats, setChats] = useState<WhatsappChat[]>([]);
  const [userCache, setUserCache] = useState<Record<string, WhatsappUser>>({});
  const [contacts, setContacts] = useState<WhatsappContact[]>(() =>
    activePhone ? readWaContacts(activePhone) : []
  );
  const [chatSearch, setChatSearch] = useState('');
  const [showMenu, setShowMenu] = useState(false);

  // Sub-screens
  const [screen, setScreen] = useState<'main' | 'new_chat' | 'new_contact' | 'chat' | 'settings'>('main');
  const [peerPhoneDigits, setPeerPhoneDigits] = useState<string | null>(null);
  const [peerUser, setPeerUser] = useState<WhatsappUser | null>(null);
  const [messages, setMessages] = useState<WhatsappMessage[]>([]);
  const [composerText, setComposerText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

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

  // Settings edit
  const [editName, setEditName] = useState('');
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);
  const settingsAvatarRef = useRef<HTMLInputElement | null>(null);

  // Persist draft whenever it changes (so exiting & returning resumes exact step!)
  const updateDraft = (patch: Partial<WhatsappOnboardingDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      saveWaOnboardingDraft(next);
      return next;
    });
  };

  useEffect(() => {
    const sync = () => {
      const ph = getActiveWaPhone();
      setActivePhone(ph);
      if (ph) setContacts(readWaContacts(ph));
    };
    window.addEventListener(WA_EVENT, sync);
    return () => window.removeEventListener(WA_EVENT, sync);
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
        setUserCache((prev) => ({ ...prev, [u.phoneDigits]: u }));
      }
    });
    const unsubChats = subscribeToWaChats(activePhone, (list) => {
      setChats(list);
      // Resolve missing peer profiles
      list.forEach((c) => {
        const other = c.participants.find((p) => p !== activePhone) || activePhone;
        if (other && !userCache[other]) {
          void findWaUserByPhone(other).then((u) => {
            if (u) setUserCache((prev) => ({ ...prev, [other]: u }));
          });
        }
      });
    });
    setContacts(readWaContacts(activePhone));
    return () => {
      unsubMe();
      unsubChats();
    };
  }, [activePhone]);

  // Live messages inside active chat
  useEffect(() => {
    if (screen !== 'chat' || !activePhone || !peerPhoneDigits) return;
    const chatId = buildWaChatId(activePhone, peerPhoneDigits);
    void markWaChatRead(chatId, activePhone);
    const unsub = subscribeToWaMessages(chatId, (list) => {
      setMessages(list);
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    });
    return () => unsub();
  }, [screen, activePhone, peerPhoneDigits]);

  // Setting up progress animation -> uploads account to Firestore
  useEffect(() => {
    if (activePhone || draft.step !== 'setting_up') return;
    setSetupProgress(10);
    let cancelled = false;
    const t1 = setTimeout(() => !cancelled && setSetupProgress(55), 350);
    const t2 = setTimeout(() => !cancelled && setSetupProgress(85), 850);
    const t3 = setTimeout(async () => {
      const res = await registerOrUpdateWaUser({
        phoneDigits: draft.phoneDigits,
        displayPhone: draft.fullFormattedPhone,
        name: draft.displayName || draft.fullFormattedPhone,
        avatarDataUrl: draft.avatarDataUrl,
      });
      if (!cancelled && res.ok && res.user) {
        setSetupProgress(100);
        setMe(res.user);
        setActivePhone(res.user.phoneDigits);
      }
    }, 1250);
    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [activePhone, draft.step, draft.phoneDigits, draft.fullFormattedPhone, draft.displayName, draft.avatarDataUrl]);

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
      // Try exact digits first; if starts with 0 and 11 digits (e.g. Nigerian local 0901...), convert to 234...
      let candidates = [digits];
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
        subtitle: 'Message yourself',
        isSaved: true,
        avatar: me?.avatarDataUrl || null,
      };
    }
    const saved = contacts.find((c) => c.phoneDigits === phoneDigits);
    const remote = userCache[phoneDigits];
    if (saved) {
      return {
        title: saved.savedName,
        subtitle: remote?.displayPhone || saved.displayPhone,
        isSaved: true,
        avatar: remote?.avatarDataUrl || null,
      };
    }
    return {
      title: remote?.displayPhone || `+${phoneDigits}`,
      subtitle: remote?.name ? `~ ${remote.name}` : '',
      isSaved: false,
      avatar: remote?.avatarDataUrl || null,
    };
  };

  const openChatWith = async (phoneDigits: string, knownUser?: WhatsappUser | null) => {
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

  const totalUnread = useMemo(() => {
    if (!activePhone) return 0;
    return chats.reduce((sum, c) => sum + (Number(c.unreadBy?.[activePhone]) || 0), 0);
  }, [chats, activePhone]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRY_PHONE_LIST;
    return COUNTRY_PHONE_LIST.filter(
      (c) => c.name.toLowerCase().includes(q) || c.dialCode.includes(q)
    );
  }, [countrySearch]);

  // =========================================================================
  // ONBOARDING FLOW (Persists across app close!)
  // =========================================================================
  if (!activePhone) {
    // LEGAL VIEW MODAL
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
        // Check if this phone number exists on the user's device!
        const matched = deviceNumbers.all.find(
          (n) => normalizePhoneDigits(n) === fullDigits
        );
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

            <h2 className="text-[20px] font-bold text-center text-[#e9edef]">
              Enter your phone number
            </h2>
            <p className="text-[12.5px] text-[#8696a0] text-center mt-2 leading-relaxed">
              WhatsApp will verify your account and may send account-related SMS messages.
            </p>

            {/* Country picker */}
            <div className="mt-7 max-w-[270px] mx-auto space-y-4">
              <button
                type="button"
                onClick={() => setCountryPickerOpen(true)}
                className="w-full pb-2 border-b border-[#00a884] flex items-center justify-between text-[15px] text-[#e9edef] cursor-pointer"
              >
                <span className="truncate flex-1 text-center font-medium">
                  {draft.countryName
                    .toLowerCase()
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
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

              {/* Subtle helper showing user's own SIM numbers if they want to tap to fill */}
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

          {/* Connecting modal matching screenshot */}
          {isConnecting && (
            <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-6">
              <div className="bg-[#232d36] rounded-md px-6 py-5 w-full max-w-[300px] flex items-center gap-4 shadow-2xl">
                <RefreshCw className="w-6 h-6 text-[#25d366] animate-spin shrink-0" />
                <span className="text-[15px] text-[#e9edef]">Connecting...</span>
              </div>
            </div>
          )}

          {/* Country selector modal */}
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
        // Check if account already exists in Firestore -> prefill name/photo if returning!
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
            <h2 className="text-[20px] font-bold text-center text-[#e9edef]">
              Verifying your number
            </h2>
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
              {codeError && (
                <p className="text-[12px] text-rose-400 text-center mt-3">{codeError}</p>
              )}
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
            <p className="text-[13px] text-[#8696a0] mt-2">
              Optional — you can skip or change this later.
            </p>
            <input
              ref={avatarFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handlePhotoPick}
            />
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

    // Setting up progress screen (matches Screenshot_20261225-114218_66456a8c.png)
    return (
      <div className="h-full w-full bg-[#0b141a] text-white flex flex-col items-center justify-center px-10 select-none">
        <WaAvatar photoUrl={draft.avatarDataUrl} label="" size="xl" />
        <p className="mt-4 text-[15px] text-[#8696a0] font-medium">{draft.displayName}</p>
        <p className="mt-7 text-[15px] text-[#e9edef] font-medium">Setting up</p>
        <div className="mt-3 w-full max-w-[220px] h-[4px] rounded-full bg-[#202c33] overflow-hidden">
          <div
            className="h-full bg-[#25d366] rounded-full transition-all duration-300"
            style={{ width: `${setupProgress}%` }}
          />
        </div>
      </div>
    );
  }

  // =========================================================================
  // NEW CONTACT SCREEN (matches Screenshot_20261225-115712_c9946cde.png)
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
          <button
            type="button"
            onClick={() => setScreen('new_chat')}
            className="p-1 text-zinc-200 cursor-pointer"
          >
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
              {ncOnWa === 'checking' && (
                <p className="text-[12px] text-[#8696a0]">Checking WhatsApp...</p>
              )}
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
              <button
                type="button"
                onClick={() => setNcCountryOpen(false)}
                className="p-1 text-zinc-200 cursor-pointer"
              >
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
                  <span className="text-sm">
                    {c.name.toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase())}
                  </span>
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
  // GREEN '+' NEW CHAT / SEARCH SCREEN
  // (matches Screenshots 115603, 115733, 120027, 120202)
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
              <button
                type="button"
                onClick={() => setAddChatSearch('')}
                className="text-[#8696a0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pb-8">
          {/* Quick actions when search empty */}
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

          {/* Live Phone Lookup Result (matches "Not in your contacts" screenshots) */}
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
                      <p className="text-[15.5px] font-medium text-white truncate">
                        {searchedRemoteUser.displayPhone}
                      </p>
                      <p className="text-[13px] text-[#8696a0] truncate">
                        ~ {searchedRemoteUser.name}
                      </p>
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
                <div className="flex items-center justify-between gap-3 py-1.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <WaAvatar label="" size="md" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-medium text-white truncate">
                        {addChatSearch.trim()}
                      </p>
                      <p className="text-[12px] text-[#8696a0]">Not on WhatsApp yet</p>
                    </div>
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

          {/* Saved Contacts & Self */}
          <div className="px-4 pt-3">
            <p className="text-[12.5px] font-semibold text-[#8696a0] mb-2">
              Contacts on WhatsApp
            </p>
            {!addChatSearch.trim() && (
              <button
                type="button"
                onClick={() => openChatWith(activePhone, me)}
                className="w-full flex items-center gap-3.5 py-2.5 text-left hover:bg-white/5 rounded-xl px-1 -mx-1 cursor-pointer"
              >
                <WaAvatar photoUrl={me?.avatarDataUrl} label={me?.name} size="md" />
                <div>
                  <p className="text-[15.5px] font-semibold text-white">
                    {me?.name || 'You'} (You)
                  </p>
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
                    <p className="text-[15.5px] font-semibold text-white truncate">
                      {c.savedName}
                    </p>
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
  // ACTIVE CHAT CONVERSATION (matches Screenshot_20261225-115523_d971374a.png)
  // =========================================================================
  if (screen === 'chat' && peerPhoneDigits) {
    const info = getContactDisplay(peerPhoneDigits);
    const handleSend = async () => {
      if (!composerText.trim()) return;
      const txt = composerText;
      setComposerText('');
      await sendWaMessage({
        senderPhone: activePhone,
        recipientPhone: peerPhoneDigits,
        text: txt,
      });
    };

    return (
      <div className="h-full w-full bg-[#0b141a] text-white flex flex-col select-none">
        {/* Header */}
        <div className="pt-11 pb-2.5 px-3 bg-[#1f2c34] flex items-center justify-between gap-2 shrink-0 border-b border-white/5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setPeerPhoneDigits(null);
                setScreen('main');
              }}
              className="p-1 text-zinc-200 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <WaAvatar photoUrl={peerUser?.avatarDataUrl || info.avatar} label={info.title} size="sm" />
            <div className="min-w-0">
              <p className="text-[15px] font-semibold text-white truncate">{info.title}</p>
              {info.subtitle && !info.isSaved && (
                <p className="text-[11px] text-[#8696a0] truncate">{info.subtitle}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-4 pr-2 text-zinc-200 shrink-0">
            <Video className="w-5 h-5" />
            <Phone className="w-4.5 h-4.5" />
            <MoreVertical className="w-5 h-5" />
          </div>
        </div>

        {/* Messages */}
        <div
          className="flex-1 overflow-y-auto px-3 py-4 space-y-2"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.03) 0%, transparent 45%), #0b141a',
          }}
        >
          {messages.length === 0 ? (
            <div className="text-center text-[11.5px] text-[#8696a0] bg-[#182229]/90 px-4 py-2 rounded-xl max-w-[240px] mx-auto mt-10">
              Messages are synced privately with your WhatsApp cloud account.
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.senderPhone === activePhone;
              return (
                <div
                  key={m.id}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-[14px] shadow-sm ${
                      isMine
                        ? 'bg-[#005c4b] text-[#e9edef] rounded-tr-sm'
                        : 'bg-[#202c33] text-[#e9edef] rounded-tl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words leading-snug">{m.text}</p>
                    <div className="flex items-center justify-end gap-1 mt-0.5">
                      <span className="text-[10px] text-white/60 tabular-nums">
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </span>
                      {isMine && (
                        <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input bar */}
        <div className="px-2 pb-6 pt-2 flex items-center gap-2 shrink-0 bg-[#0b141a]">
          <div className="flex-1 bg-[#202c33] rounded-full px-3.5 py-2 flex items-center gap-2.5">
            <Smile className="w-5 h-5 text-[#8696a0] shrink-0" />
            <input
              type="text"
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSend();
              }}
              placeholder="Message"
              className="flex-1 bg-transparent text-[14.5px] text-white placeholder:text-[#8696a0] focus:outline-none"
            />
            <Paperclip className="w-5 h-5 text-[#8696a0] shrink-0" />
            <Camera className="w-5 h-5 text-[#8696a0] shrink-0" />
          </div>
          <button
            type="button"
            onClick={() => void handleSend()}
            className="w-11 h-11 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SETTINGS SCREEN
  // =========================================================================
  if (screen === 'settings' || tab === 'tools') {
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

    return (
      <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none">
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

        <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
          <div className="flex flex-col items-center">
            <input
              ref={settingsAvatarRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleSettingsPhoto}
            />
            <button
              type="button"
              onClick={() => settingsAvatarRef.current?.click()}
              className="relative cursor-pointer"
            >
              <WaAvatar photoUrl={me?.avatarDataUrl} label={me?.name} size="xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#25d366] text-[#0b141a] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
            </button>
            <p className="mt-3 text-sm font-mono text-[#00a884]">{me?.displayPhone}</p>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-[#8696a0]">Display Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full bg-[#202c33] rounded-xl px-3.5 py-3 text-sm text-white focus:outline-none border border-white/10 focus:border-[#25d366]"
            />
            <button
              type="button"
              onClick={() => void handleSaveProfile()}
              className="w-full py-2.5 rounded-full bg-[#25d366] text-[#0b141a] font-bold text-sm cursor-pointer mt-2"
            >
              Save Profile
            </button>
            {settingsMsg && (
              <p className="text-xs text-[#25d366] text-center flex items-center justify-center gap-1">
                <Check className="w-3.5 h-3.5" /> {settingsMsg}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveWaPhone(null);
              setScreen('main');
              setTab('chats');
            }}
            className="w-full py-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Log out of WhatsApp
          </button>
        </div>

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
                <span className={`text-[11px] font-semibold ${active ? 'text-white' : 'text-[#8696a0]'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN CHATS LIST (matches Screenshot_20261225-115510_276201ab.png)
  // =========================================================================
  const visibleChats = chats.filter((c) => {
    const other = c.participants.find((p) => p !== activePhone) || activePhone;
    const info = getContactDisplay(other);
    const q = chatSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      info.title.toLowerCase().includes(q) ||
      (c.lastMessageText || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="h-full w-full bg-[#0b141a] text-[#e9edef] flex flex-col select-none relative">
      {/* Header */}
      <div className="pt-11 pb-2.5 px-4 flex items-center justify-between shrink-0 relative">
        <h1 className="text-[22px] font-bold text-white tracking-tight">WhatsApp</h1>
        <div className="flex items-center gap-4 text-zinc-200">
          <Camera className="w-5 h-5" />
          <button
            type="button"
            onClick={() => setShowMenu((v) => !v)}
            className="cursor-pointer"
          >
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
                setActiveWaPhone(null);
              }}
              className="w-full px-4 py-3 text-left text-sm text-rose-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Log out
            </button>
          </div>
        )}
      </div>

      {/* Search bar */}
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

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-2 pb-20">
        {tab === 'chats' ? (
          visibleChats.length === 0 ? (
            <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-6">
              <p className="text-sm font-semibold text-zinc-300">No chats yet</p>
              <p className="text-xs text-[#8696a0] mt-1">
                Tap the green button below to message someone on WhatsApp.
              </p>
            </div>
          ) : (
            <div>
              {visibleChats.map((c) => {
                const other = c.participants.find((p) => p !== activePhone) || activePhone;
                const info = getContactDisplay(other);
                const unread = Number(c.unreadBy?.[activePhone]) || 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openChatWith(other)}
                    className="w-full px-2.5 py-2.5 flex items-center gap-3 hover:bg-white/5 rounded-xl text-left cursor-pointer"
                  >
                    <WaAvatar photoUrl={info.avatar} label={info.title} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[15.5px] font-semibold text-white truncate">
                          {info.title}
                        </p>
                        <span
                          className={`text-[11px] shrink-0 tabular-nums ${
                            unread > 0 ? 'text-[#25d366] font-semibold' : 'text-[#8696a0]'
                          }`}
                        >
                          {c.lastMessageAt
                            ? new Date(c.lastMessageAt).toLocaleTimeString([], {
                                hour: 'numeric',
                                minute: '2-digit',
                              })
                            : ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-[13px] text-[#8696a0] truncate">
                          {c.lastMessageSender === activePhone ? '✓✓ ' : ''}
                          {c.lastMessageText}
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
          <div className="py-20 text-center text-xs text-[#8696a0]">No status updates yet</div>
        )}
      </div>

      {/* Floating Green Add Chat Button */}
      <button
        type="button"
        onClick={() => setScreen('new_chat')}
        className="absolute right-4 bottom-24 w-14 h-14 rounded-2xl bg-[#25d366] text-[#0b141a] flex items-center justify-center shadow-2xl active:scale-95 transition cursor-pointer"
        title="New chat"
      >
        <MessageSquarePlus className="w-6 h-6" />
      </button>

      {/* Bottom Nav Bar */}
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
              <span className={`text-[11px] font-semibold ${active ? 'text-white' : 'text-[#8696a0]'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
