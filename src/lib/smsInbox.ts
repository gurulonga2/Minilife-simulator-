import { getSimulatedTime } from './time';
import { pushSystemNotification } from './notifications';

export interface DeviceSmsMessage {
  id: string;
  sender: string;
  body: string;
  code?: string;
  toPhone?: string;
  timestampMs: number;
  read: boolean;
}

export const DEVICE_SMS_INBOX_KEY = 'device_sms_inbox_v1';
export const DEVICE_SMS_UPDATED_EVENT = 'device_sms_updated';

export function readSmsInbox(): DeviceSmsMessage[] {
  try {
    const raw = localStorage.getItem(DEVICE_SMS_INBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSmsInbox(list: DeviceSmsMessage[]): void {
  try {
    localStorage.setItem(DEVICE_SMS_INBOX_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(DEVICE_SMS_UPDATED_EVENT));
}

export function getUnreadSmsCount(): number {
  return readSmsInbox().reduce((acc, m) => acc + (m && !m.read ? 1 : 0), 0);
}

export function markAllSmsRead(): void {
  const list = readSmsInbox();
  if (!list.some((m) => !m.read)) return;
  writeSmsInbox(list.map((m) => ({ ...m, read: true })));
}

export function deleteSmsMessage(id: string): void {
  writeSmsInbox(readSmsInbox().filter((m) => m.id !== id));
}

export function clearAllSmsMessages(): void {
  writeSmsInbox([]);
}

/**
 * Generates a realistic 6-digit SMS code formatted as `123-456` and delivers it
 * to the device Messages app with a system notification banner (never sends email).
 */
export function deliverWhatsappVerificationSms(toPhone: string): string {
  const raw6 = String(Math.floor(100000 + Math.random() * 900000));
  const dashed = `${raw6.slice(0, 3)}-${raw6.slice(3)}`;
  const hashChars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789';
  let hash = '';
  for (let i = 0; i < 11; i++) {
    hash += hashChars[Math.floor(Math.random() * hashChars.length)];
  }
  const now = getSimulatedTime();
  const body = `<#> Your WhatsApp code: ${dashed}\nDon't share this code with others\n${hash}`;

  const msg: DeviceSmsMessage = {
    id: `sms_${now}_${Math.random().toString(36).slice(2, 6)}`,
    sender: 'WhatsApp',
    body,
    code: raw6,
    toPhone,
    timestampMs: now,
    read: false,
  };

  const next = [msg, ...readSmsInbox()].slice(0, 100);
  writeSmsInbox(next);

  const tsLabel = new Date(now).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  pushSystemNotification({
    title: 'Messages',
    messagePreview: `WhatsApp: Your WhatsApp code: ${dashed}`,
    timestamp: tsLabel,
  });
  window.dispatchEvent(
    new CustomEvent('app_trigger_custom_notification', {
      detail: {
        title: 'Messages',
        body: `WhatsApp: Your WhatsApp code: ${dashed}`,
        alreadyPersisted: true,
      },
    })
  );

  return raw6;
}
