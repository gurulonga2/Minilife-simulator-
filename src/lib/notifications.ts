import { getSimulatedTime } from './time';

export interface SystemNotification {
  id: string;
  appName: string;
  iconPath: string;
  title: string;
  messagePreview: string;
  timestamp: string;
  createdAt?: number;
}

export const SYSTEM_NOTIFICATIONS_KEY = 'systemNotifications';

const svgDataUrl = (svg: string) => {
  try {
    const bytes = new TextEncoder().encode(svg);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return `data:image/svg+xml;base64,${btoa(binary)}`;
  } catch {
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }
};

export const APP_ICON_PATHS: Record<string, string> = {
  x: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#000000"/><path d="M36.3 29.1 48.2 15.3h-2.8L35 27.3 26.8 15.3h-9.5l12.5 18.2-12.5 14.5h2.8l10.9-12.7 8.7 12.7h9.5L36.3 29.1zm-3.9 4.5-1.3-1.8-10.1-14.4h4.3l8.1 11.6 1.3 1.8 10.6 15.1h-4.3l-8.6-12.3z" fill="#ffffff"/></svg>'
  ),
  facebook: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#1877F2"/><path d="M37.5 54V35.2h6.3l1-7.4h-7.3v-4.7c0-2.1.6-3.6 3.7-3.6h3.9v-6.6c-.7-.1-3-.3-5.7-.3-5.7 0-9.6 3.5-9.6 9.8v5.4h-6.4v7.4h6.4V54h7.7z" fill="#ffffff"/></svg>'
  ),
  gmail: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#ffffff"/><path d="M12 20v26h8V30l12 9 12-9v16h8V20l-20 15L12 20z" fill="#EA4335"/><path d="M12 20l20 15 20-15" fill="none" stroke="#EA4335" stroke-width="2"/></svg>'
  ),
  mail: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0ea5e9"/><rect x="12" y="18" width="40" height="28" rx="4" fill="none" stroke="#ffffff" stroke-width="4"/><path d="M14 21l18 14 18-14" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  ),
  whatsapp: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#25D366"/><path d="M32 14c-9.9 0-18 7.8-18 17.5 0 3.3.9 6.4 2.6 9.1L14 50l9.7-2.5c2.5 1.3 5.3 2 8.3 2 9.9 0 18-7.8 18-17.5S41.9 14 32 14z" fill="#ffffff"/><path d="M26 24c-.6 0-1.5.5-1.8 1.5-.3 1-.3 2.5.8 4.4 1.1 1.9 3.6 5.2 7.3 6.8 3.7 1.6 4.6 1.3 5.4 1 .8-.3 2.2-1.3 2.5-2.3.3-1 .3-1.8.1-2s-.7-.4-1.5-.8-2.4-1.2-2.8-1.3-.7-.2-1 .3-.9 1.2-1.2 1.4-.5.3-1 .1-2-.8-3.8-2.4c-1.4-1.3-2.4-2.8-2.6-3.3-.3-.5 0-.8.2-1 .2-.2.5-.6.7-.9.2-.3.3-.5.4-.8.1-.3 0-.6-.1-.9-.1-.3-.9-2.2-1.3-3-.4-.8-.8-.7-1.1-.7z" fill="#25D366"/></svg>'
  ),
  imessage: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#22c55e"/><path d="M32 15c-10.5 0-19 7.2-19 16 0 4.8 2.5 9.1 6.5 12-.4 2.4-1.5 5-3.2 6.8 3.2-.4 6.6-1.7 9-3.4 2.1.5 4.4.8 6.7.8 10.5 0 19-7.2 19-16s-8.5-16.2-19-16.2z" fill="#ffffff"/></svg>'
  ),
  monipay: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#121212"/><rect x="6" y="6" width="52" height="52" rx="12" fill="#00C37A"/><text x="32" y="42" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="30" fill="#052e16">₦</text></svg>'
  ),
  btcgo: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#09090b"/><circle cx="32" cy="32" r="22" fill="#f59e0b"/><text x="32" y="42" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="28" fill="#09090b">₿</text></svg>'
  ),
  gobet: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#120408"/><path d="M10 36 L34 26 L46 23 L48 27 L38 32 L52 34 L52 39 L22 39 L12 44 L10 40 Z" fill="#e50539"/><path d="M22 18 L38 18 L35 25 L22 25 Z" fill="#ff335c"/></svg>'
  ),
  polynational: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0A1128"/><circle cx="32" cy="32" r="18" fill="none" stroke="#f59e0b" stroke-width="3"/><ellipse cx="32" cy="32" rx="9" ry="18" fill="none" stroke="#f59e0b" stroke-width="2.5"/><line x1="14" y1="32" x2="50" y2="32" stroke="#f59e0b" stroke-width="2.5"/></svg>'
  ),
  shopit: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#4f46e5"/><path d="M18 24h28l-2 24H20l-2-24z" fill="#ffffff"/><path d="M24 24v-4a8 8 0 0 1 16 0v4" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/></svg>'
  ),
  shopwithscrip: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#059669"/><rect x="16" y="24" width="32" height="24" rx="4" fill="#ffffff"/><path d="M32 24v24M16 34h32" stroke="#059669" stroke-width="4"/></svg>'
  ),
  cardcosmic: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#581c87"/><rect x="14" y="20" width="36" height="24" rx="4" fill="#fbbf24"/><rect x="14" y="26" width="36" height="5" fill="#1e1b4b"/></svg>'
  ),
  storage: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#d97706"/><path d="M16 24l16-8 16 8v18l-16 8-16-8V24z" fill="#ffffff"/><path d="M16 24l16 8 16-8M32 32v18" fill="none" stroke="#d97706" stroke-width="3"/></svg>'
  ),
  music: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#f43f5e"/><path d="M26 42V20l18-4v22" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="22" cy="43" r="5" fill="#ffffff"/><circle cx="40" cy="39" r="5" fill="#ffffff"/></svg>'
  ),
  ferizon: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#b91c1c"/><text x="32" y="43" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="32" fill="#ffffff">F</text></svg>'
  ),
  safari: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#ffffff"/><circle cx="32" cy="32" r="22" fill="#0ea5e9"/><polygon points="32,16 37,32 32,48 27,32" fill="#ffffff"/><polygon points="32,16 37,32 27,32" fill="#ef4444"/></svg>'
  ),
  lifestyle: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#6366f1"/><path d="M32 14l4.5 13.5L50 32l-13.5 4.5L32 50l-4.5-13.5L14 32l13.5-4.5z" fill="#fbbf24"/></svg>'
  ),
  system: svgDataUrl(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#18181b"/><path d="M32 16a10 10 0 0 0-10 10v8l-4 5v2h28v-2l-4-5v-8a10 10 0 0 0-10-10z" fill="#34d399"/><circle cx="32" cy="46" r="3.5" fill="#34d399"/></svg>'
  ),
};

export const resolveAppNotificationMeta = (
  rawTitle: string = '',
  rawBody: string = ''
): { appName: string; iconPath: string } => {
  const trimmedTitle = (rawTitle || '').trim();
  const lowerTitle = trimmedTitle.toLowerCase();
  const t = `${trimmedTitle} ${rawBody}`.toLowerCase();

  if (
    lowerTitle === 'x' ||
    lowerTitle.startsWith('x ') ||
    lowerTitle.startsWith('x:') ||
    t.includes('x ads') ||
    t.includes('x premium') ||
    t.includes('x subscriptions') ||
    t.includes('x chats') ||
    t.includes('x notifications') ||
    t.includes('twitter')
  ) {
    return { appName: trimmedTitle || 'X', iconPath: APP_ICON_PATHS.x };
  }

  if (t.includes('whatsapp')) {
    return { appName: 'WhatsApp', iconPath: APP_ICON_PATHS.whatsapp };
  }
  if (lowerTitle === 'facebook' || (t.includes('facebook') && !t.includes('gmail'))) {
    return { appName: 'Facebook', iconPath: APP_ICON_PATHS.facebook };
  }
  if (t.includes('imessage') || t.includes('group:')) {
    return { appName: 'iMessage', iconPath: APP_ICON_PATHS.imessage };
  }
  if (t.includes('gmail')) {
    return { appName: 'Gmail', iconPath: APP_ICON_PATHS.gmail };
  }
  if (t.includes('mail') || t.includes('email') || t.includes('inbox')) {
    return { appName: 'Mail', iconPath: APP_ICON_PATHS.mail };
  }
  if (t.includes('monipay')) {
    return { appName: 'MoniPay', iconPath: APP_ICON_PATHS.monipay };
  }
  if (t.includes('btcgo')) {
    return { appName: 'BTCgo', iconPath: APP_ICON_PATHS.btcgo };
  }
  if (t.includes('gobet') || t.includes('aviator')) {
    return { appName: 'Gobet', iconPath: APP_ICON_PATHS.gobet };
  }
  if (t.includes('polynational') || t.includes('swiss wire') || t.includes('world elite')) {
    return { appName: 'Polynational', iconPath: APP_ICON_PATHS.polynational };
  }
  if (t.includes('shopwithscrip')) {
    return { appName: 'ShopWithScrip', iconPath: APP_ICON_PATHS.shopwithscrip };
  }
  if (t.includes('card cosmic') || t.includes('cardcosmic')) {
    return { appName: 'Card Cosmic', iconPath: APP_ICON_PATHS.cardcosmic };
  }
  if (t.includes('shopit') || t.includes('cart')) {
    return { appName: 'Shopit', iconPath: APP_ICON_PATHS.shopit };
  }
  if (t.includes('storage') || t.includes('inventory')) {
    return { appName: 'Storage', iconPath: APP_ICON_PATHS.storage };
  }
  if (t.includes('music') || t.includes('song')) {
    return { appName: 'Music', iconPath: APP_ICON_PATHS.music };
  }
  if (t.includes('ferizon')) {
    return { appName: 'Ferizon', iconPath: APP_ICON_PATHS.ferizon };
  }
  if (t.includes('safari') || t.includes('lightweb') || t.includes('darkweb') || t.includes('log delivered')) {
    return { appName: 'Safari', iconPath: APP_ICON_PATHS.safari };
  }
  if (
    t.includes('lifestyle') ||
    t.includes('president') ||
    t.includes('career') ||
    t.includes('property') ||
    t.includes('position') ||
    t.includes('job')
  ) {
    return { appName: 'Lifestyle', iconPath: APP_ICON_PATHS.lifestyle };
  }

  return {
    appName: rawTitle?.trim() || 'System',
    iconPath: APP_ICON_PATHS.system,
  };
};

export const readSystemNotifications = (): SystemNotification[] => {
  try {
    const raw = localStorage.getItem(SYSTEM_NOTIFICATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, any> => Boolean(item && typeof item === 'object'))
      .map((item, idx) => {
        const title = typeof item.title === 'string' ? item.title : '';
        const messagePreview =
          typeof item.messagePreview === 'string'
            ? item.messagePreview
            : typeof item.body === 'string'
              ? item.body
              : '';
        const meta = resolveAppNotificationMeta(item.appName || title, messagePreview);
        const parsedCreatedAt =
          typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
            ? item.createdAt
            : undefined;
        const storedIcon = typeof item.iconPath === 'string' ? item.iconPath.trim() : '';
        const resolvedIcon =
          !storedIcon || storedIcon.startsWith('data:image/svg+xml')
            ? meta.iconPath
            : storedIcon;
        return {
          id: typeof item.id === 'string' && item.id ? item.id : `sys_notif_${idx}_${Date.now()}`,
          appName: typeof item.appName === 'string' && item.appName.trim() ? item.appName : meta.appName,
          iconPath: resolvedIcon,
          title: title || meta.appName,
          messagePreview,
          timestamp: typeof item.timestamp === 'string' && item.timestamp.trim() ? item.timestamp : 'now',
          createdAt: parsedCreatedAt,
        };
      });
  } catch {
    return [];
  }
};

export const writeSystemNotifications = (items: SystemNotification[]) => {
  try {
    localStorage.setItem(SYSTEM_NOTIFICATIONS_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('Failed to persist systemNotifications:', e);
  }
  window.dispatchEvent(new Event('system_notifications_updated'));
};

export const ensureSystemNotificationsInitialized = () => {
  try {
    if (localStorage.getItem(SYSTEM_NOTIFICATIONS_KEY) === null) {
      localStorage.setItem(SYSTEM_NOTIFICATIONS_KEY, JSON.stringify([]));
    }
  } catch {}
};

export const pushSystemNotification = (input: {
  id?: string;
  appName?: string;
  iconPath?: string;
  title: string;
  messagePreview: string;
  timestamp?: string;
  createdAt?: number;
}): SystemNotification => {
  const meta = resolveAppNotificationMeta(input.appName || input.title, input.messagePreview);
  const simNow = input.createdAt ?? getSimulatedTime();
  const entry: SystemNotification = {
    id: input.id || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    appName: input.appName?.trim() || meta.appName,
    iconPath: input.iconPath?.trim() || meta.iconPath,
    title: input.title,
    messagePreview: input.messagePreview,
    timestamp:
      input.timestamp ||
      new Date(simNow).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    createdAt: simNow,
  };

  const current = readSystemNotifications();
  const updated = [entry, ...current].slice(0, 60);
  writeSystemNotifications(updated);
  return entry;
};

export const formatRelativeNotificationTime = (
  createdAt?: number,
  nowMs: number = getSimulatedTime(),
  fallbackTimestamp?: string
): string => {
  if (typeof createdAt !== 'number' || !Number.isFinite(createdAt)) {
    return fallbackTimestamp || 'now';
  }

  const diffMs = Math.max(0, nowMs - createdAt);
  const diffSeconds = Math.floor(diffMs / 1000);
  if (diffSeconds <= 59) {
    return 'now';
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes <= 59) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours <= 24) {
    return `${diffHours}h ago`;
  }

  const createdDate = new Date(createdAt);
  const nowDate = new Date(nowMs);
  const createdDayStart = new Date(
    createdDate.getFullYear(),
    createdDate.getMonth(),
    createdDate.getDate()
  ).getTime();
  const nowDayStart = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate()
  ).getTime();
  const dayDiff = Math.round((nowDayStart - createdDayStart) / 86_400_000);

  if (dayDiff === 1) {
    return 'Yesterday';
  }

  return createdDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

export const removeSystemNotificationById = (id: string): SystemNotification[] => {
  const current = readSystemNotifications();
  const updated = current.filter(n => n.id !== id);
  writeSystemNotifications(updated);
  return updated;
};

export const clearAllSystemNotifications = (): SystemNotification[] => {
  writeSystemNotifications([]);
  return [];
};
