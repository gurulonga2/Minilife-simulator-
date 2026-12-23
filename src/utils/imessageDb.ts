export interface IMessageAccount {
  id: string; // 'user_account'
  name: string;
  country: string;
  password: string;
  phoneNumber: string;
  handle?: string;
  avatarUrl?: string;
  createdAt: number;
}

export interface IMessageContact {
  id: string;
  name: string;
  phoneNumber: string;
  handle?: string;
  avatarUrl?: string;
  avatarColor: string;
  onlineStatus?: 'online' | 'offline' | 'typing';
  lastSeen?: string;
}

export type MessageStatus = 'sent' | 'delivered' | 'read';

export interface IMessageItem {
  id: string;
  threadId: string; // contact.id
  sender: 'user' | 'contact';
  text?: string;
  image?: string; // Base64 or image URL
  status?: MessageStatus; // For 'user' sent messages: 'sent' | 'delivered' | 'read'
  read?: boolean; // For 'contact' received messages
  timestamp: string;
  createdAt: number;
}

import { requestDevicePersistentStorage } from '../lib/permanentPhotoVault';

const DB_NAME = 'iMessageDB_v2';
const DB_VERSION = 1;

export const openDB = (): Promise<IDBDatabase> => {
  requestDevicePersistentStorage();
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains('account')) {
        db.createObjectStore('account', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('contacts')) {
        db.createObjectStore('contacts', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('threads')) {
        const store = db.createObjectStore('threads', { keyPath: 'id' });
        store.createIndex('threadId', 'threadId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const getStoredAccount = async (): Promise<IMessageAccount | null> => {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('account', 'readonly');
      const store = tx.objectStore('account');
      const req = store.get('user_account');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Error fetching stored account:', err);
    return null;
  }
};

export const saveStoredAccount = async (account: IMessageAccount): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('account', 'readwrite');
    const store = tx.objectStore('account');
    store.put(account);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const getStoredContacts = async (): Promise<IMessageContact[]> => {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('contacts', 'readonly');
      const store = tx.objectStore('contacts');
      const req = store.getAll();
      req.onsuccess = async () => {
        let contacts = req.result || [];
        if (contacts.length === 0) {
          // Seed initial rich contacts
          const defaultContacts: IMessageContact[] = [
            {
              id: 'c_1',
              name: 'Sarah Connor',
              phoneNumber: '+1 (202) 555-0199',
              handle: '@sconnor',
              avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
              avatarColor: 'bg-indigo-600',
              onlineStatus: 'online'
            },
            {
              id: 'c_2',
              name: 'Apple Concierge',
              phoneNumber: '+1 (800) 275-2273',
              handle: '@apple_support',
              avatarUrl: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=150&auto=format&fit=crop&q=80',
              avatarColor: 'bg-blue-600',
              onlineStatus: 'online'
            },
            {
              id: 'c_3',
              name: 'Marcus Vance',
              phoneNumber: '+44 7911 123456',
              handle: '@marcus_v',
              avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
              avatarColor: 'bg-purple-600',
              onlineStatus: 'offline',
              lastSeen: '12m ago'
            },
            {
              id: 'c_4',
              name: 'Polynational Support',
              phoneNumber: '+234 801 234 5678',
              handle: '@polynational',
              avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
              avatarColor: 'bg-emerald-600',
              onlineStatus: 'online'
            }
          ];
          for (const c of defaultContacts) {
            await addStoredContact(c);
          }
          contacts = defaultContacts;
        }
        resolve(contacts);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Error getting stored contacts:', err);
    return [];
  }
};

export const addStoredContact = async (contact: IMessageContact): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('contacts', 'readwrite');
    const store = tx.objectStore('contacts');
    store.put(contact);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const deleteStoredContact = async (contactId: string): Promise<void> => {
  const db = await openDB();
  // 1. Delete contact record
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('contacts', 'readwrite');
    const store = tx.objectStore('contacts');
    const req = store.delete(contactId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });

  // 2. Delete all messages for this contact thread
  await deleteThreadMessages(contactId);
};

export const getStoredMessages = async (threadId: string): Promise<IMessageItem[]> => {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('threads', 'readonly');
      const store = tx.objectStore('threads');
      const index = store.index('threadId');
      const req = index.getAll(threadId);
      req.onsuccess = async () => {
        let items = (req.result || []) as IMessageItem[];
        if (items.length === 0) {
          // Seed initial messages per thread
          let initialMsgs: IMessageItem[] = [];
          const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

          if (threadId === 'c_1') {
            initialMsgs = [
              {
                id: 'init_c1_1',
                threadId: 'c_1',
                sender: 'contact',
                text: 'Hey there! Are you ready for the project review today?',
                read: false,
                timestamp: '09:41 AM',
                createdAt: Date.now() - 3600000
              }
            ];
          } else if (threadId === 'c_2') {
            initialMsgs = [
              {
                id: 'init_c2_1',
                threadId: 'c_2',
                sender: 'contact',
                text: 'Welcome to iMessage Concierge! How can we assist your Apple ID today?',
                read: true,
                timestamp: 'Yesterday',
                createdAt: Date.now() - 86400000
              }
            ];
          } else {
            initialMsgs = [
              {
                id: 'init_' + threadId,
                threadId,
                sender: 'contact',
                text: 'Welcome to iMessage! Send a message or attach a photo to get started.',
                read: true,
                timestamp: nowTime,
                createdAt: Date.now()
              }
            ];
          }

          for (const msg of initialMsgs) {
            await saveStoredMessage(msg);
          }
          items = initialMsgs;
        }
        items.sort((a, b) => a.createdAt - b.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('Error getting stored messages:', err);
    return [];
  }
};

export const saveStoredMessage = async (message: IMessageItem): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('threads', 'readwrite');
    const store = tx.objectStore('threads');
    store.put(message);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
};

export const updateStoredMessageStatus = async (messageId: string, status: MessageStatus): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('threads', 'readwrite');
    const store = tx.objectStore('threads');
    const getReq = store.get(messageId);
    getReq.onsuccess = () => {
      const msg = getReq.result as IMessageItem;
      if (msg) {
        msg.status = status;
        store.put(msg);
      }
      resolve();
    };
    getReq.onerror = () => reject(getReq.error);
  });
};

export const deleteStoredMessage = async (messageId: string): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('threads', 'readwrite');
    const store = tx.objectStore('threads');
    const req = store.delete(messageId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
};

export const deleteThreadMessages = async (threadId: string): Promise<void> => {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('threads', 'readwrite');
    const store = tx.objectStore('threads');
    const index = store.index('threadId');
    const req = index.getAllKeys(threadId);
    req.onsuccess = () => {
      const keys = req.result;
      for (const key of keys) {
        store.delete(key);
      }
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
};

export const generatePhoneNumberForCountry = (countryName: string): string => {
  const codeMap: Record<string, string> = {
    'Nigeria': '+234',
    'United States': '+1',
    'Canada': '+1',
    'United Kingdom': '+44',
    'Ghana': '+233',
    'South Africa': '+27',
    'India': '+91',
    'Germany': '+49',
    'France': '+33',
    'Australia': '+61',
    'United Arab Emirates': '+971'
  };

  const prefix = codeMap[countryName] || '+234';
  let digits = '';
  for (let i = 0; i < 10; i++) {
    if (i === 0) {
      digits += Math.floor(Math.random() * 9 + 1).toString();
    } else {
      digits += Math.floor(Math.random() * 10).toString();
    }
  }
  return `${prefix}${digits}`;
};
