import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { getSimulatedTime } from './time';
import { normalizePhoneDigits } from './phoneNumbers';
import { pushSystemNotification } from './notifications';

export const WA_USERS_COLLECTION = 'whatsapp_users';
export const WA_CHATS_COLLECTION = 'whatsapp_chats';
export const WA_MESSAGES_COLLECTION = 'whatsapp_messages';

export const WA_ONBOARDING_DRAFT_KEY = 'wa_cloud_onboarding_draft_v1';
export const WA_ACTIVE_PHONE_KEY = 'wa_cloud_active_phone_v1';
export const WA_CONTACTS_KEY = 'wa_cloud_contacts_v1';
export const WA_EVENT = 'wa_cloud_state_updated';

export interface WhatsappUser {
  phoneDigits: string; // normalized digits doc ID
  displayPhone: string; // formatted e.g. +234 802 123 4567
  name: string; // emojis & special chars allowed
  avatarDataUrl: string | null;
  about: string;
  createdAt: number;
  updatedAt: number;
}

export interface WhatsappContact {
  phoneDigits: string;
  displayPhone: string;
  savedName: string;
  createdAt: number;
}

export interface WhatsappChat {
  id: string; // sorted pair `numA__numB` or `numA__numA` (self)
  participants: string[];
  lastMessageText: string;
  lastMessageSender: string;
  lastMessageAt: number;
  unreadBy: Record<string, number>;
  updatedAt: number;
}

export interface WhatsappMessage {
  id: string;
  chatId: string;
  senderPhone: string;
  recipientPhone: string;
  text: string;
  createdAt: number;
  status: 'sent' | 'delivered' | 'read';
}

export type WhatsappOnboardingStep =
  | 'welcome'
  | 'phone'
  | 'verify'
  | 'name'
  | 'photo'
  | 'setting_up';

export interface WhatsappOnboardingDraft {
  step: WhatsappOnboardingStep;
  agreedAt?: number;
  countryName: string;
  dialCode: string;
  phoneInput: string;
  fullFormattedPhone: string;
  phoneDigits: string;
  expectedCode: string;
  displayName: string;
  avatarDataUrl: string | null;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  GET = 'get',
  LIST = 'list',
}

function handleWaError(err: unknown, op: OperationType, path: string) {
  console.warn(
    'WhatsApp Firestore Error:',
    JSON.stringify({
      error: err instanceof Error ? err.message : String(err),
      userId: auth.currentUser?.uid,
      op,
      path,
    })
  );
}

// =========================================================================
// PERSISTENT ONBOARDING DRAFT & SESSION
// =========================================================================

export function readWaOnboardingDraft(): WhatsappOnboardingDraft {
  try {
    const raw = localStorage.getItem(WA_ONBOARDING_DRAFT_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<WhatsappOnboardingDraft>;
      if (p && p.step) {
        return {
          step: p.step,
          agreedAt: p.agreedAt,
          countryName: p.countryName || 'NIGERIA',
          dialCode: p.dialCode || '+234',
          phoneInput: p.phoneInput || '',
          fullFormattedPhone: p.fullFormattedPhone || '',
          phoneDigits: p.phoneDigits || '',
          expectedCode: p.expectedCode || '',
          displayName: p.displayName || '',
          avatarDataUrl: p.avatarDataUrl || null,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    step: 'welcome',
    countryName: 'NIGERIA',
    dialCode: '+234',
    phoneInput: '',
    fullFormattedPhone: '',
    phoneDigits: '',
    expectedCode: '',
    displayName: '',
    avatarDataUrl: null,
  };
}

export function saveWaOnboardingDraft(draft: WhatsappOnboardingDraft): void {
  try {
    localStorage.setItem(WA_ONBOARDING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function clearWaOnboardingDraft(): void {
  try {
    localStorage.removeItem(WA_ONBOARDING_DRAFT_KEY);
  } catch {
    // ignore
  }
}

export function getActiveWaPhone(): string | null {
  try {
    const v = localStorage.getItem(WA_ACTIVE_PHONE_KEY);
    return v && v.length >= 6 ? v : null;
  } catch {
    return null;
  }
}

export function setActiveWaPhone(phoneDigits: string | null): void {
  try {
    if (!phoneDigits) localStorage.removeItem(WA_ACTIVE_PHONE_KEY);
    else localStorage.setItem(WA_ACTIVE_PHONE_KEY, phoneDigits);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(WA_EVENT));
}

// =========================================================================
// SAVED CONTACTS (LOCAL PER PHONE)
// =========================================================================

export function readWaContacts(ownerPhoneDigits: string): WhatsappContact[] {
  try {
    const raw = localStorage.getItem(`${WA_CONTACTS_KEY}_${ownerPhoneDigits}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWaContact(ownerPhoneDigits: string, contact: WhatsappContact): WhatsappContact[] {
  const list = readWaContacts(ownerPhoneDigits);
  const filtered = list.filter((c) => c.phoneDigits !== contact.phoneDigits);
  const next = [contact, ...filtered];
  try {
    localStorage.setItem(`${WA_CONTACTS_KEY}_${ownerPhoneDigits}`, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(WA_EVENT));
  return next;
}

export function deleteWaContact(ownerPhoneDigits: string, targetDigits: string): WhatsappContact[] {
  const next = readWaContacts(ownerPhoneDigits).filter((c) => c.phoneDigits !== targetDigits);
  try {
    localStorage.setItem(`${WA_CONTACTS_KEY}_${ownerPhoneDigits}`, JSON.stringify(next));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(WA_EVENT));
  return next;
}

// =========================================================================
// CHAT ID & FIRESTORE USER OPS
// =========================================================================

export function buildWaChatId(phoneA: string, phoneB: string): string {
  const a = normalizePhoneDigits(phoneA);
  const b = normalizePhoneDigits(phoneB);
  return [a, b].sort().join('__');
}

export async function findWaUserByPhone(rawPhone: string): Promise<WhatsappUser | null> {
  const digits = normalizePhoneDigits(rawPhone);
  if (!digits || digits.length < 7) return null;
  const path = `${WA_USERS_COLLECTION}/${digits}`;
  try {
    const snap = await getDoc(doc(db, WA_USERS_COLLECTION, digits));
    if (snap.exists()) {
      return snap.data() as WhatsappUser;
    }
    return null;
  } catch (err) {
    handleWaError(err, OperationType.GET, path);
    return null;
  }
}

export async function registerOrUpdateWaUser(params: {
  phoneDigits: string;
  displayPhone: string;
  name: string;
  avatarDataUrl: string | null;
  about?: string;
}): Promise<{ ok: boolean; user?: WhatsappUser; error?: string }> {
  const digits = normalizePhoneDigits(params.phoneDigits);
  if (!digits) return { ok: false, error: 'Invalid phone number.' };
  const now = getSimulatedTime();
  const user: WhatsappUser = {
    phoneDigits: digits,
    displayPhone: params.displayPhone,
    name: params.name.trim() || params.displayPhone,
    avatarDataUrl: params.avatarDataUrl || null,
    about: params.about || 'Hey there! I am using WhatsApp.',
    createdAt: now,
    updatedAt: now,
  };
  try {
    await setDoc(doc(db, WA_USERS_COLLECTION, digits), user, { merge: true });
    setActiveWaPhone(digits);
    clearWaOnboardingDraft();
    return { ok: true, user };
  } catch (err) {
    handleWaError(err, OperationType.CREATE, `${WA_USERS_COLLECTION}/${digits}`);
    return { ok: false, error: 'Could not connect to WhatsApp servers. Please retry.' };
  }
}

export function subscribeToWaUser(
  phoneDigits: string,
  onChange: (user: WhatsappUser | null) => void
): () => void {
  const digits = normalizePhoneDigits(phoneDigits);
  if (!digits) return () => {};
  return onSnapshot(
    doc(db, WA_USERS_COLLECTION, digits),
    (snap) => onChange(snap.exists() ? (snap.data() as WhatsappUser) : null),
    (err) => handleWaError(err, OperationType.GET, `${WA_USERS_COLLECTION}/${digits}`)
  );
}

export function subscribeToWaChats(
  myDigits: string,
  onChange: (chats: WhatsappChat[]) => void
): () => void {
  const digits = normalizePhoneDigits(myDigits);
  if (!digits) return () => {};
  const q = query(
    collection(db, WA_CHATS_COLLECTION),
    where('participants', 'array-contains', digits),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as WhatsappChat)
        .sort((a, b) => (b.lastMessageAt || 0) - (a.lastMessageAt || 0));
      onChange(list);
    },
    (err) => handleWaError(err, OperationType.LIST, WA_CHATS_COLLECTION)
  );
}

export function subscribeToWaMessages(
  chatId: string,
  onChange: (messages: WhatsappMessage[]) => void
): () => void {
  if (!chatId) return () => {};
  const q = query(
    collection(db, WA_MESSAGES_COLLECTION),
    where('chatId', '==', chatId),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as WhatsappMessage)
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      onChange(list);
    },
    (err) => handleWaError(err, OperationType.LIST, WA_MESSAGES_COLLECTION)
  );
}

export async function sendWaMessage(params: {
  senderPhone: string;
  recipientPhone: string;
  text: string;
}): Promise<{ ok: boolean; error?: string }> {
  const s = normalizePhoneDigits(params.senderPhone);
  const r = normalizePhoneDigits(params.recipientPhone);
  const cleanText = params.text.trim();
  if (!s || !r || !cleanText) return { ok: false };

  const chatId = buildWaChatId(s, r);
  const now = getSimulatedTime();
  const msgId = `wam_${now}_${Math.random().toString(36).slice(2, 7)}`;

  const msg: WhatsappMessage = {
    id: msgId,
    chatId,
    senderPhone: s,
    recipientPhone: r,
    text: cleanText,
    createdAt: now,
    status: s === r ? 'read' : 'delivered',
  };

  try {
    await setDoc(doc(db, WA_MESSAGES_COLLECTION, msgId), msg);

    const chatRef = doc(db, WA_CHATS_COLLECTION, chatId);
    const snap = await getDoc(chatRef);
    const prevUnread = snap.exists() ? (snap.data() as WhatsappChat).unreadBy || {} : {};
    const nextUnread: Record<string, number> = { ...prevUnread };
    if (s !== r) {
      nextUnread[r] = (Number(nextUnread[r]) || 0) + 1;
    }
    nextUnread[s] = 0;

    const chatDoc: WhatsappChat = {
      id: chatId,
      participants: s === r ? [s] : [s, r].sort(),
      lastMessageText: cleanText,
      lastMessageSender: s,
      lastMessageAt: now,
      unreadBy: nextUnread,
      updatedAt: now,
    };
    await setDoc(chatRef, chatDoc, { merge: true });
    return { ok: true };
  } catch (err) {
    handleWaError(err, OperationType.CREATE, `${WA_MESSAGES_COLLECTION}/${msgId}`);
    return { ok: false, error: 'Message failed to send.' };
  }
}

export async function markWaChatRead(chatId: string, myDigits: string): Promise<void> {
  try {
    await updateDoc(doc(db, WA_CHATS_COLLECTION, chatId), {
      [`unreadBy.${normalizePhoneDigits(myDigits)}`]: 0,
    });
  } catch {
    // chat doc might not exist yet
  }
}

export function notifyNewWaMessage(senderLabel: string, text: string) {
  const ts = new Date(getSimulatedTime()).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  pushSystemNotification({
    title: 'WhatsApp',
    messagePreview: `${senderLabel}: ${text}`,
    timestamp: ts,
  });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: { title: 'WhatsApp', body: `${senderLabel}: ${text}`, alreadyPersisted: true },
    })
  );
}
