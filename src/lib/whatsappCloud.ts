import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  arrayUnion,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { getSimulatedTime } from './time';
import { normalizePhoneDigits } from './phoneNumbers';
import { pushSystemNotification } from './notifications';

export const WA_USERS_COLLECTION = 'whatsapp_users';
export const WA_CHATS_COLLECTION = 'whatsapp_chats';
export const WA_MESSAGES_COLLECTION = 'whatsapp_messages';
export const WA_STATUSES_COLLECTION = 'whatsapp_statuses';
export const MAX_WA_STATUSES_PER_USER = 100;

export const WA_ONBOARDING_DRAFT_KEY = 'wa_cloud_onboarding_draft_v1';
export const WA_ACTIVE_PHONE_KEY = 'wa_cloud_active_phone_v1';
export const WA_CONTACTS_KEY = 'wa_cloud_contacts_v1';
export const WA_EVENT = 'wa_cloud_state_updated';

export const WA_ONLINE_STALE_MS = 65_000; // Consider offline if heartbeat > 65s old

export interface WhatsappUser {
  phoneDigits: string;
  displayPhone: string;
  name: string;
  avatarDataUrl: string | null;
  about: string;
  createdAt: number;
  updatedAt: number;
  isOnline?: boolean;
  lastSeenAt?: number; // simulated ms for human-friendly display
  lastHeartbeatAt?: number; // real UTC Date.now() ms for accurate online detection
  showOnlineStatus?: boolean;
  readReceiptsEnabled?: boolean;
  isVerified?: boolean;
  plusActive?: boolean;
  plusIconId?: string;
  plusActivatedAt?: number;
  plusExpiresAt?: number;
  plusGraceEndsAt?: number;
}

export interface WhatsappContact {
  phoneDigits: string;
  displayPhone: string;
  savedName: string;
  createdAt: number;
}

export interface WhatsappChat {
  id: string;
  participants: string[];
  lastMessageText: string;
  lastMessageSender: string;
  lastMessageAt: number;
  lastMessageStatus?: 'sent' | 'delivered' | 'read';
  unreadBy: Record<string, number>;
  updatedAt: number;
}

export interface WhatsappStatusReplyQuote {
  statusId: string;
  ownerPhone: string;
  type: 'text' | 'image';
  text?: string;
  mediaDataUrl?: string;
  bgColor?: string;
}

export interface WhatsappMessageReplyQuote {
  messageId: string;
  senderPhone: string;
  text: string;
  mediaType?: 'image' | 'file' | 'audio';
}

export interface WhatsappSharedContactCard {
  phoneDigits: string;
  displayPhone: string;
  displayName: string;
  avatarDataUrl?: string | null;
}

export interface WhatsappMessage {
  id: string;
  chatId: string;
  senderPhone: string;
  recipientPhone: string;
  text: string;
  createdAt: number;
  status: 'sent' | 'delivered' | 'read';
  mediaType?: 'image' | 'file' | 'audio';
  mediaDataUrl?: string;
  mediaName?: string;
  mediaMime?: string;
  mediaSize?: number;
  audioDurationSec?: number;
  replyToStatus?: WhatsappStatusReplyQuote;
  replyToMessage?: WhatsappMessageReplyQuote;
  contactCard?: WhatsappSharedContactCard;
  isForwarded?: boolean;
  editedAt?: number;
  deletedFor?: string[];
  deletedForEveryone?: boolean;
}

export interface WhatsappStatusView {
  phoneDigits: string;
  viewedAt: number;
}

export interface WhatsappStatus {
  id: string;
  ownerPhone: string;
  type: 'text' | 'image';
  text?: string;
  bgColor?: string;
  fontStyle?: string; // e.g. 'sans' | 'serif' | 'mono' | 'script' | 'display'
  mediaDataUrl?: string;
  createdAt: number;
  expiresAt: number;
  views: WhatsappStatusView[];
  likes: string[];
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
  DELETE = 'delete',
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
// SAVED CONTACTS (LOCAL PER USER — Preferred Nicknames!)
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
// CHAT ID, PRESENCE & FIRESTORE USER OPS
// =========================================================================

export function buildWaChatId(phoneA: string, phoneB: string): string {
  const a = normalizePhoneDigits(phoneA);
  const b = normalizePhoneDigits(phoneB);
  return [a, b].sort().join('__');
}

export function isUserActuallyOnline(user?: WhatsappUser | null, nowUtc = Date.now()): boolean {
  if (!user || !user.isOnline) return false;
  if (!user.lastHeartbeatAt) return Boolean(user.isOnline);
  return nowUtc - user.lastHeartbeatAt < WA_ONLINE_STALE_MS;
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

function withFirestoreTimeout<T>(promise: Promise<T>, ms = 12000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error('timeout'));
    }, ms);
    promise
      .then((val) => {
        window.clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        window.clearTimeout(timer);
        reject(err);
      });
  });
}

function stripUndefinedFields<T extends Record<string, any>>(obj: T): T {
  const out: Record<string, any> = {};
  Object.keys(obj).forEach((k) => {
    if (obj[k] !== undefined) out[k] = obj[k];
  });
  return out as T;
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
  const patch = {
    phoneDigits: digits,
    displayPhone: params.displayPhone,
    name: (params.name || '').trim() || params.displayPhone,
    avatarDataUrl: params.avatarDataUrl || null,
    about: params.about || 'Hey there! I am using WhatsApp.',
    updatedAt: now,
    isOnline: true,
    lastSeenAt: now,
    lastHeartbeatAt: Date.now(),
  };
  try {
    const ref = doc(db, WA_USERS_COLLECTION, digits);
    let existingData: WhatsappUser | null = null;
    try {
      const existing = await withFirestoreTimeout(getDoc(ref), 8000);
      if (existing.exists()) {
        existingData = existing.data() as WhatsappUser;
      }
    } catch {
      // Proceed with clean upsert/merge if reading existing doc stalls or times out
    }
    const mergedRaw: WhatsappUser = existingData
      ? ({
          ...existingData,
          ...patch,
          // Keep existing avatar/name if logging back in without providing a new one
          avatarDataUrl:
            patch.avatarDataUrl !== null
              ? patch.avatarDataUrl
              : existingData.avatarDataUrl || null,
          about: params.about ? params.about : existingData.about || patch.about,
          createdAt: existingData.createdAt || now,
        } as WhatsappUser)
      : ({
          ...patch,
          createdAt: now,
          showOnlineStatus: true,
          readReceiptsEnabled: true,
          isVerified: false,
          plusActive: false,
        } as WhatsappUser);
    const fullDoc = stripUndefinedFields(mergedRaw);
    await withFirestoreTimeout(setDoc(ref, fullDoc, { merge: true }), 12000);
    setActiveWaPhone(digits);
    clearWaOnboardingDraft();
    return { ok: true, user: fullDoc };
  } catch (err) {
    handleWaError(err, OperationType.CREATE, `${WA_USERS_COLLECTION}/${digits}`);
    return {
      ok: false,
      error:
        err instanceof Error && err.message === 'timeout'
          ? 'Connection timed out while signing in. Please tap Retry.'
          : 'Could not connect to WhatsApp servers. Please retry.',
    };
  }
}

export async function deleteWaAccountInCloud(
  phoneDigits: string
): Promise<{ ok: boolean; error?: string }> {
  const digits = normalizePhoneDigits(phoneDigits);
  if (!digits) return { ok: false, error: 'Invalid account.' };

  try {
    // 1. Delete all statuses posted by this user
    try {
      const statusSnap = await withFirestoreTimeout(
        getDocs(query(collection(db, WA_STATUSES_COLLECTION), where('ownerPhone', '==', digits))),
        10000
      );
      if (!statusSnap.empty) {
        const batch = writeBatch(db);
        statusSnap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    } catch (e) {
      handleWaError(e, OperationType.DELETE, WA_STATUSES_COLLECTION);
    }

    // 2. Delete chats involving this user and messages inside those chats
    try {
      const chatSnap = await withFirestoreTimeout(
        getDocs(
          query(
            collection(db, WA_CHATS_COLLECTION),
            where('participants', 'array-contains', digits)
          )
        ),
        10000
      );
      for (const chatDoc of chatSnap.docs) {
        try {
          const msgSnap = await withFirestoreTimeout(
            getDocs(query(collection(db, WA_MESSAGES_COLLECTION), where('chatId', '==', chatDoc.id))),
            10000
          );
          if (!msgSnap.empty) {
            const msgBatch = writeBatch(db);
            msgSnap.docs.forEach((m) => msgBatch.delete(m.ref));
            await msgBatch.commit();
          }
        } catch (e) {
          handleWaError(e, OperationType.DELETE, WA_MESSAGES_COLLECTION);
        }
        try {
          await deleteDoc(chatDoc.ref);
        } catch (e) {
          handleWaError(e, OperationType.DELETE, `${WA_CHATS_COLLECTION}/${chatDoc.id}`);
        }
      }
    } catch (e) {
      handleWaError(e, OperationType.DELETE, WA_CHATS_COLLECTION);
    }

    // 3. Delete the user profile document in Firestore
    await withFirestoreTimeout(deleteDoc(doc(db, WA_USERS_COLLECTION, digits)), 10000);

    // 4. Clear local contacts, active session, and onboarding draft
    try {
      const rawContacts = localStorage.getItem(WA_CONTACTS_KEY);
      if (rawContacts) {
        const parsed = JSON.parse(rawContacts) as Record<string, WhatsappContact[]>;
        if (parsed && typeof parsed === 'object') {
          delete parsed[digits];
          localStorage.setItem(WA_CONTACTS_KEY, JSON.stringify(parsed));
        }
      }
    } catch {
      // ignore local contact cleanup error
    }
    try {
      localStorage.removeItem(`wa_plus_meta_v1_${digits}`);
      localStorage.removeItem(`wa_plus_active_${digits}`);
    } catch {
      // ignore
    }
    clearWaOnboardingDraft();
    setActiveWaPhone(null);
    return { ok: true };
  } catch (err) {
    handleWaError(err, OperationType.DELETE, `${WA_USERS_COLLECTION}/${digits}`);
    return { ok: false, error: 'Could not delete account from cloud. Please try again.' };
  }
}

export async function setWaPresence(phoneDigits: string, isOnline: boolean): Promise<void> {
  const digits = normalizePhoneDigits(phoneDigits);
  if (!digits) return;
  try {
    await updateDoc(doc(db, WA_USERS_COLLECTION, digits), {
      isOnline,
      lastSeenAt: getSimulatedTime(),
      lastHeartbeatAt: Date.now(),
    });
  } catch {
    // user doc may not exist yet
  }
}

export async function updateWaPrivacy(
  phoneDigits: string,
  patch: { showOnlineStatus?: boolean; readReceiptsEnabled?: boolean }
): Promise<void> {
  const digits = normalizePhoneDigits(phoneDigits);
  if (!digits) return;
  try {
    await setDoc(
      doc(db, WA_USERS_COLLECTION, digits),
      { ...patch, updatedAt: getSimulatedTime() },
      { merge: true }
    );
  } catch (err) {
    handleWaError(err, OperationType.UPDATE, `${WA_USERS_COLLECTION}/${digits}`);
  }
}

export function formatLastSeen(lastSeenAt?: number, nowMs?: number): string {
  if (!lastSeenAt) return '';
  const now = nowMs ?? getSimulatedTime();
  const seen = new Date(lastSeenAt);
  const current = new Date(now);
  const timeStr = seen.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const sameDay =
    seen.getFullYear() === current.getFullYear() &&
    seen.getMonth() === current.getMonth() &&
    seen.getDate() === current.getDate();
  if (sameDay) return `last seen today at ${timeStr}`;

  const yest = new Date(current);
  yest.setDate(current.getDate() - 1);
  const isYesterday =
    seen.getFullYear() === yest.getFullYear() &&
    seen.getMonth() === yest.getMonth() &&
    seen.getDate() === yest.getDate();
  if (isYesterday) return `last seen yesterday at ${timeStr}`;

  return `last seen ${seen.toLocaleDateString([], { month: 'short', day: 'numeric' })} at ${timeStr}`;
}

export function formatStatusRelativeTime(ts: number, nowMs?: number): string {
  const now = nowMs ?? getSimulatedTime();
  const diffMin = Math.floor((now - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? '' : 's'} ago`;
  const d = new Date(ts);
  const c = new Date(now);
  const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (
    d.getFullYear() === c.getFullYear() &&
    d.getMonth() === c.getMonth() &&
    d.getDate() === c.getDate()
  ) {
    return `Today, ${timeStr}`;
  }
  return `Yesterday, ${timeStr}`;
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
    limit(150)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as WhatsappMessage)
        .sort((a, b) => {
          const ra = Number((a as WhatsappMessage & { realCreatedAt?: number }).realCreatedAt ?? a.createdAt ?? 0);
          const rb = Number((b as WhatsappMessage & { realCreatedAt?: number }).realCreatedAt ?? b.createdAt ?? 0);
          if (ra !== rb) return ra - rb;
          if ((a.createdAt || 0) !== (b.createdAt || 0)) return (a.createdAt || 0) - (b.createdAt || 0);
          return String(a.id || '').localeCompare(String(b.id || ''));
        });
      onChange(list);
    },
    (err) => handleWaError(err, OperationType.LIST, WA_MESSAGES_COLLECTION)
  );
}

export async function sendWaMessage(params: {
  senderPhone: string;
  recipientPhone: string;
  text: string;
  mediaType?: 'image' | 'file' | 'audio';
  mediaDataUrl?: string;
  mediaName?: string;
  mediaMime?: string;
  mediaSize?: number;
  audioDurationSec?: number;
  replyToStatus?: WhatsappStatusReplyQuote;
  replyToMessage?: WhatsappMessageReplyQuote;
  contactCard?: WhatsappSharedContactCard;
  isForwarded?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const s = normalizePhoneDigits(params.senderPhone);
  const r = normalizePhoneDigits(params.recipientPhone);
  const cleanText = params.text.trim();
  if (!s || !r || (!cleanText && !params.mediaDataUrl && !params.contactCard)) return { ok: false };

  const chatId = buildWaChatId(s, r);
  const now = getSimulatedTime();
  const msgId = `wam_${now}_${Math.random().toString(36).slice(2, 7)}`;

  const msg: WhatsappMessage & { realCreatedAt?: number } = {
    id: msgId,
    chatId,
    senderPhone: s,
    recipientPhone: r,
    text: cleanText,
    createdAt: now,
    realCreatedAt: Date.now(),
    status: s === r ? 'read' : 'delivered',
  };

  if (params.mediaType && params.mediaDataUrl) {
    msg.mediaType = params.mediaType;
    msg.mediaDataUrl = params.mediaDataUrl;
    if (params.mediaName) msg.mediaName = params.mediaName;
    if (params.mediaMime) msg.mediaMime = params.mediaMime;
    if (typeof params.mediaSize === 'number') msg.mediaSize = params.mediaSize;
    if (typeof params.audioDurationSec === 'number') msg.audioDurationSec = params.audioDurationSec;
  }
  if (params.replyToStatus) msg.replyToStatus = params.replyToStatus;
  if (params.replyToMessage) msg.replyToMessage = params.replyToMessage;
  if (params.contactCard) msg.contactCard = params.contactCard;
  if (params.isForwarded) msg.isForwarded = true;

  const previewText = params.contactCard
    ? `Contact: ${params.contactCard.displayName}`
    : params.mediaType === 'audio'
      ? `Voice message (${params.audioDurationSec || 1}s)`
      : params.mediaType === 'image'
        ? cleanText
          ? `Photo: ${cleanText}`
          : 'Photo'
        : params.mediaType === 'file'
          ? params.mediaName
            ? `File: ${params.mediaName}`
            : 'Document'
          : params.replyToStatus
            ? `Replied to status: ${cleanText}`
            : cleanText;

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
      lastMessageText: previewText,
      lastMessageSender: s,
      lastMessageAt: now,
      lastMessageStatus: s === r ? 'read' : 'delivered',
      unreadBy: nextUnread,
      updatedAt: now,
    };
    await setDoc(chatRef, chatDoc, { merge: true });
    return { ok: true };
  } catch (err) {
    handleWaError(err, OperationType.CREATE, `${WA_MESSAGES_COLLECTION}/${msgId}`);
    return { ok: false, error: 'Message failed to send. Attachments must stay under 600KB.' };
  }
}

export async function editWaMessage(
  msgId: string,
  chatId: string,
  newText: string
): Promise<{ ok: boolean; error?: string }> {
  const clean = newText.trim();
  if (!msgId || !clean) return { ok: false };
  const now = getSimulatedTime();
  try {
    await updateDoc(doc(db, WA_MESSAGES_COLLECTION, msgId), {
      text: clean,
      editedAt: now,
    });
    if (chatId) {
      const chatRef = doc(db, WA_CHATS_COLLECTION, chatId);
      const snap = await getDoc(chatRef);
      if (snap.exists()) {
        await updateDoc(chatRef, { lastMessageText: clean, updatedAt: now });
      }
    }
    return { ok: true };
  } catch (err) {
    handleWaError(err, OperationType.UPDATE, `${WA_MESSAGES_COLLECTION}/${msgId}`);
    return { ok: false, error: 'Could not edit message.' };
  }
}

export async function deleteWaMessageForMe(msgId: string, myDigits: string): Promise<void> {
  const d = normalizePhoneDigits(myDigits);
  if (!msgId || !d) return;
  try {
    await updateDoc(doc(db, WA_MESSAGES_COLLECTION, msgId), {
      deletedFor: arrayUnion(d),
    });
  } catch (err) {
    handleWaError(err, OperationType.UPDATE, `${WA_MESSAGES_COLLECTION}/${msgId}`);
  }
}

export async function deleteWaMessageForEveryone(msgId: string, chatId: string): Promise<void> {
  if (!msgId) return;
  try {
    await updateDoc(doc(db, WA_MESSAGES_COLLECTION, msgId), {
      deletedForEveryone: true,
      text: '',
      mediaDataUrl: '',
      mediaName: '',
      contactCard: null,
      replyToMessage: null,
      replyToStatus: null,
    });
    if (chatId) {
      await updateDoc(doc(db, WA_CHATS_COLLECTION, chatId), {
        lastMessageText: 'This message was deleted',
        updatedAt: getSimulatedTime(),
      });
    }
  } catch (err) {
    handleWaError(err, OperationType.UPDATE, `${WA_MESSAGES_COLLECTION}/${msgId}`);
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

export async function markWaMessagesRead(
  chatId: string,
  readerDigits: string,
  allowBlueTicks: boolean
): Promise<void> {
  const reader = normalizePhoneDigits(readerDigits);
  if (!chatId || !reader) return;
  await markWaChatRead(chatId, reader);
  if (!allowBlueTicks) return;

  try {
    const q = query(
      collection(db, WA_MESSAGES_COLLECTION),
      where('chatId', '==', chatId),
      where('recipientPhone', '==', reader),
      limit(120)
    );
    const snap = await getDocs(q);
    const unread = snap.docs.filter((d) => (d.data() as WhatsappMessage).status !== 'read');
    if (unread.length === 0) return;

    const batch = writeBatch(db);
    unread.forEach((d) => {
      batch.update(d.ref, { status: 'read' });
    });
    batch.set(
      doc(db, WA_CHATS_COLLECTION, chatId),
      { lastMessageStatus: 'read' },
      { merge: true }
    );
    await batch.commit();
  } catch (err) {
    handleWaError(err, OperationType.UPDATE, `${WA_MESSAGES_COLLECTION}/${chatId}`);
  }
}

// =========================================================================
// STATUSES (UP TO 100 PER USER, 15 BG COLORS & FONTS!)
// =========================================================================

export function subscribeToWaStatuses(
  onChange: (statuses: WhatsappStatus[]) => void
): () => void {
  const q = query(collection(db, WA_STATUSES_COLLECTION), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const now = getSimulatedTime();
      const list = snap.docs
        .map((d) => d.data() as WhatsappStatus)
        .filter((s) => !s.expiresAt || s.expiresAt > now)
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      onChange(list);
    },
    (err) => handleWaError(err, OperationType.LIST, WA_STATUSES_COLLECTION)
  );
}

export async function postWaStatus(params: {
  ownerPhone: string;
  type: 'text' | 'image';
  text?: string;
  bgColor?: string;
  fontStyle?: string;
  mediaDataUrl?: string;
  existingCount?: number;
}): Promise<{ ok: boolean; error?: string; status?: WhatsappStatus }> {
  const owner = normalizePhoneDigits(params.ownerPhone);
  if (!owner) return { ok: false, error: 'Invalid account.' };
  if ((params.existingCount || 0) >= MAX_WA_STATUSES_PER_USER) {
    return { ok: false, error: `Maximum of ${MAX_WA_STATUSES_PER_USER} active statuses reached.` };
  }
  const now = getSimulatedTime();
  const id = `wast_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const status: WhatsappStatus = {
    id,
    ownerPhone: owner,
    type: params.type,
    createdAt: now,
    expiresAt: now + 24 * 60 * 60 * 1000,
    views: [],
    likes: [],
  };
  if (params.text?.trim()) status.text = params.text.trim();
  if (params.bgColor) status.bgColor = params.bgColor;
  if (params.fontStyle) status.fontStyle = params.fontStyle;
  if (params.mediaDataUrl) status.mediaDataUrl = params.mediaDataUrl;

  try {
    await setDoc(doc(db, WA_STATUSES_COLLECTION, id), status);
    return { ok: true, status };
  } catch (err) {
    handleWaError(err, OperationType.CREATE, `${WA_STATUSES_COLLECTION}/${id}`);
    return { ok: false, error: 'Could not upload status. Try a smaller photo.' };
  }
}

export async function deleteWaStatus(statusId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, WA_STATUSES_COLLECTION, statusId));
  } catch (err) {
    handleWaError(err, OperationType.DELETE, `${WA_STATUSES_COLLECTION}/${statusId}`);
  }
}

export async function markWaStatusViewed(
  status: WhatsappStatus,
  viewerDigits: string
): Promise<void> {
  const viewer = normalizePhoneDigits(viewerDigits);
  if (!viewer || viewer === status.ownerPhone) return;
  const already = (status.views || []).some((v) => v.phoneDigits === viewer);
  if (already) return;
  const nextViews = [...(status.views || []), { phoneDigits: viewer, viewedAt: getSimulatedTime() }];
  try {
    await updateDoc(doc(db, WA_STATUSES_COLLECTION, status.id), { views: nextViews });
  } catch (err) {
    handleWaError(err, OperationType.UPDATE, `${WA_STATUSES_COLLECTION}/${status.id}`);
  }
}

export async function toggleWaStatusLike(
  status: WhatsappStatus,
  likerDigits: string
): Promise<boolean> {
  const liker = normalizePhoneDigits(likerDigits);
  if (!liker || liker === status.ownerPhone) return false;
  const likes = status.likes || [];
  const exists = likes.includes(liker);
  const nextLikes = exists ? likes.filter((l) => l !== liker) : [...likes, liker];
  try {
    await updateDoc(doc(db, WA_STATUSES_COLLECTION, status.id), { likes: nextLikes });
    return !exists;
  } catch (err) {
    handleWaError(err, OperationType.UPDATE, `${WA_STATUSES_COLLECTION}/${status.id}`);
    return exists;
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
