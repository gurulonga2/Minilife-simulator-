import { getHeavyItem, setHeavyItem } from './db';

export type WAStatusType = 'text' | 'image' | 'video';

export interface WAStatusViewEntry {
  contactId: string;
  viewedAt: number;
}

export interface WAStatusLikeEntry {
  contactId: string;
  likedAt: number;
}

export interface WAStatusReplyEntry {
  id: string;
  contactId: string;
  contactName: string;
  text: string;
  createdAt: number;
}

export interface WAStatusReplyMeta {
  statusId: string;
  ownerId: string;
  ownerName: string;
  type: WAStatusType;
  text?: string;
  caption?: string;
  mediaId?: string;
  bgColor?: string;
  durationSec?: number;
  accentColor?: string;
}

export interface WAStatusItem {
  id: string;
  ownerId: string; // 'me' or contact.id
  type: WAStatusType;
  text?: string;
  caption?: string;
  mediaId?: string;
  mimeType?: string;
  durationSec?: number;
  bgColor?: string;
  fontStyle?: string;
  createdAt: number;
  views: WAStatusViewEntry[];
  likes: WAStatusLikeEntry[];
  replies: WAStatusReplyEntry[];
  viewedByMe: boolean;
  likedByMe: boolean;
}

export const STATUS_EXPIRY_MS = 24 * 60 * 60 * 1000;

export const statusesKeyFor = (accountId: string) => `wa_statuses_${accountId}`;

export const STATUS_BG_COLORS: string[] = [
  '#f88379', // Salmon Coral (matches reference)
  '#ef4444', // Crimson Red
  '#ec4899', // Rose Pink
  '#9333ea', // Royal Purple
  '#6366f1', // Indigo
  '#0284c7', // Ocean Blue
  '#0d9488', // Deep Teal
  '#10b981', // Emerald Green
  '#52b788', // Soft Green
  '#84cc16', // Lime Green
  '#eab308', // Amber Gold
  '#ca8a04', // Warm Ochre
  '#ea580c', // Burnt Orange
  '#475569', // Slate Grey
  '#18181b', // Charcoal Black
];

export const STATUS_FONT_STYLES: Array<{ id: string; label: string; className: string }> = [
  { id: 'sans', label: 'Clean', className: 'font-sans font-normal tracking-normal' },
  { id: 'bold', label: 'Bold', className: 'font-sans font-extrabold tracking-tight' },
  { id: 'serif', label: 'Serif', className: 'font-serif font-medium tracking-normal' },
  { id: 'italic', label: 'Italic', className: 'font-serif italic font-semibold' },
  { id: 'mono', label: 'Mono', className: 'font-mono font-semibold tracking-wide' },
];

export function filterActiveStatuses(statuses: WAStatusItem[], nowMs: number): WAStatusItem[] {
  if (!Array.isArray(statuses)) return [];
  return statuses.filter(
    (s) => s && typeof s.createdAt === 'number' && nowMs - s.createdAt < STATUS_EXPIRY_MS
  );
}

export function loadStatusesForAccount(accountId: string, nowMs: number): WAStatusItem[] {
  if (!accountId) return [];
  try {
    const raw = localStorage.getItem(statusesKeyFor(accountId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return filterActiveStatuses(Array.isArray(parsed) ? parsed : [], nowMs);
  } catch {
    return [];
  }
}

export async function loadStatusesFromIDB(
  accountId: string,
  nowMs: number
): Promise<WAStatusItem[] | null> {
  if (!accountId) return null;
  try {
    const idbData = await getHeavyItem<WAStatusItem[]>(statusesKeyFor(accountId));
    if (Array.isArray(idbData)) {
      return filterActiveStatuses(idbData, nowMs);
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStatusesForAccount(accountId: string, statuses: WAStatusItem[]): void {
  if (!accountId) return;
  const key = statusesKeyFor(accountId);
  try {
    localStorage.setItem(key, JSON.stringify(statuses));
  } catch {
    // Ignore quota issues; IndexedDB mirror persists safely
  }
  void setHeavyItem(key, statuses).catch(() => {});
}

export function getOwnerStatusRingState(
  statuses: WAStatusItem[],
  ownerId: string,
  nowMs: number
): 'none' | 'unviewed' | 'viewed' {
  const active = statuses.filter(
    (s) => s.ownerId === ownerId && nowMs - s.createdAt < STATUS_EXPIRY_MS
  );
  if (active.length === 0) return 'none';
  const hasUnviewed = active.some((s) => !s.viewedByMe);
  return hasUnviewed ? 'unviewed' : 'viewed';
}

export function formatStatusUploadTime(createdAt: number, nowMs: number): string {
  const diffMs = Math.max(0, nowMs - createdAt);
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin} ${diffMin === 1 ? 'minute' : 'minutes'} ago`;

  const created = new Date(createdAt);
  const now = new Date(nowMs);
  const timeStr = created.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const createdDay = new Date(created.getFullYear(), created.getMonth(), created.getDate()).getTime();
  const nowDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayDiff = Math.round((nowDay - createdDay) / 86_400_000);

  if (dayDiff === 0) return `Today, ${timeStr}`;
  if (dayDiff === 1) return `Yesterday, ${timeStr}`;
  return `${created.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
}

export function formatStatusDuration(secs?: number): string {
  if (!secs || !isFinite(secs) || secs <= 0) return '0:00';
  const safe = Math.max(0, Math.round(secs));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function getStatusAccentColor(status: WAStatusItem): string {
  if (status.type === 'video') return '#a78bfa'; // Lavender purple accent (matches video reply screenshot)
  if (status.type === 'image') return '#ef4444'; // Warm red accent (matches photo reply screenshot)
  return '#f4f4f5'; // Crisp light accent (matches text reply screenshot)
}

export function buildStatusReplyMeta(
  status: WAStatusItem,
  ownerName: string
): WAStatusReplyMeta {
  return {
    statusId: status.id,
    ownerId: status.ownerId,
    ownerName,
    type: status.type,
    text: status.text,
    caption: status.caption,
    mediaId: status.mediaId,
    bgColor: status.bgColor,
    durationSec: status.durationSec,
    accentColor: getStatusAccentColor(status),
  };
}
