import { initializeApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  orderBy, 
  writeBatch,
  arrayUnion,
  arrayRemove,
  runTransaction,
  Timestamp 
} from 'firebase/firestore';

import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');

export interface UserProfile {
  uid: string;
  displayName: string;
  phoneNumber: string;
  handle: string;
  photoURL?: string;
  onlineStatus: 'online' | 'offline';
  lastSeen?: string;
  globalNotifications?: boolean;
  mutedThreadIds?: string[];
  createdAt: number;
  storageNumber?: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderUid: string;
  recipientUid: string;
  text?: string;
  image?: string;
  status: 'sent' | 'delivered' | 'read';
  read: boolean;
  readBy?: string[];
  timestamp: string;
  createdAt: number;
  deletedBy?: string[];
}

export interface UserContact {
  id: string;
  contactUid: string;
  displayName: string;
  phoneNumber: string;
  handle?: string;
  photoURL?: string;
  addedAt: number;
}

export interface GroupChat {
  id: string;
  isGroup: true;
  groupName: string;
  groupPhotoURL?: string | null;
  members: string[];
  adminUid: string;
  permissions: {
    whoCanChat: string[];
    whoCanEdit: 'admin' | 'all';
  };
  createdAt: number;
}

// Generate deterministic thread ID between two UIDs
export const getThreadId = (uid1: string, uid2: string): string => {
  return [uid1, uid2].sort().join('_');
};

// Seed default demo registered users in Firebase if not present
export const seedDefaultRegisteredUsers = async () => {
  try {
    const usersRef = collection(db, 'users');
    const snap = await getDocs(usersRef);
    
    // Seed initial accounts if database is empty or missing defaults
    const defaultSeedUsers: Omit<UserProfile, 'uid'>[] = [
      {
        displayName: 'Sarah Connor',
        phoneNumber: '+1 (202) 555-0199',
        handle: '@sconnor',
        photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        onlineStatus: 'online',
        createdAt: Date.now() - 3600000,
        storageNumber: '839201'
      },
      {
        displayName: 'Apple Concierge',
        phoneNumber: '+1 (800) 275-2273',
handle: '@apple_support',
        photoURL: 'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=150&auto=format&fit=crop&q=80',
        onlineStatus: 'online',
        createdAt: Date.now() - 86400000,
        storageNumber: '748192'
      },
      {
        displayName: 'Marcus Vance',
        phoneNumber: '+44 7911 123456',
        handle: '@marcus_v',
        photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        onlineStatus: 'offline',
        lastSeen: '12m ago',
        createdAt: Date.now() - 172800000,
        storageNumber: '592014'
      },
      {
        displayName: 'Polynational Support',
        phoneNumber: '+234 801 234 5678',
        handle: '@polynational',
        photoURL: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        onlineStatus: 'online',
        createdAt: Date.now() - 259200000,
        storageNumber: '381920'
      }
    ];

    const existingPhones = new Set<string>();
    snap.docs.forEach(docSnap => {
      const data = docSnap.data() as UserProfile;
      if (data.phoneNumber) existingPhones.add(data.phoneNumber.replace(/\s+/g, ''));
    });

    for (const seed of defaultSeedUsers) {
      const normalizedPhone = seed.phoneNumber.replace(/\s+/g, '');
      if (!existingPhones.has(normalizedPhone)) {
        const docId = 'seed_' + Math.random().toString(36).substring(2, 9);
        await setDoc(doc(db, 'users', docId), {
          ...seed,
          uid: docId
        });
      }
    }
  } catch (err) {
    console.error('Error seeding registered users:', err);
  }
};

// Anonymous/Custom Auth Helper with safe fallback
export const ensureFirebaseAuth = (): Promise<{ uid: string }> => {
  return new Promise((resolve) => {
    if (auth.currentUser) {
      resolve(auth.currentUser);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        unsubscribe();
        resolve(user);
      } else {
        try {
          const cred = await signInAnonymously(auth);
          unsubscribe();
          resolve(cred.user);
        } catch (err) {
          console.warn("signInAnonymously failed or restricted, using persistent local device UID:", err);
          unsubscribe();
          let deviceUid = localStorage.getItem('imessage_device_uid');
          if (!deviceUid) {
            deviceUid = 'usr_' + Math.random().toString(36).substring(2, 12);
            localStorage.setItem('imessage_device_uid', deviceUid);
          }
          resolve({ uid: deviceUid });
        }
      }
    });
  });
};

// Helper to recursively strip undefined properties so Firestore addDoc/setDoc never crashes
function cleanFirestoreData<T extends Record<string, any>>(obj: T): Record<string, any> {
  const cleaned: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    if (obj[key] !== undefined) {
      cleaned[key] = obj[key];
    }
  }
  return cleaned;
}

const mapUserDataToProfile = (id: string, data: any): UserProfile => {
  return {
    uid: id || data?.uid || '',
    displayName: data?.displayName || data?.fullName || 'iMessage User',
    phoneNumber: data?.phoneNumber || '',
    handle: data?.handle || data?.username || '@user',
    photoURL: data?.photoURL || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    onlineStatus: data?.onlineStatus || 'online',
    lastSeen: data?.lastSeen,
    globalNotifications: data?.globalNotifications !== undefined ? Boolean(data.globalNotifications) : true,
    mutedThreadIds: Array.isArray(data?.mutedThreadIds) ? data.mutedThreadIds : [],
    createdAt: data?.createdAt || Date.now(),
    storageNumber: data?.storageNumber || ''
  };
};

// Fetch current user's profile from Firestore with local cache fallback
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (userDoc.exists()) {
      const profile = mapUserDataToProfile(uid, userDoc.data());
      try {
        localStorage.setItem(`imessage_cached_profile_${uid}`, JSON.stringify(profile));
      } catch (e) {
        // ignore storage errors
      }
      return profile;
    }
  } catch (err) {
    console.warn('Offline or error fetching user profile from Firestore, trying local cache:', err);
  }

  try {
    const cached = localStorage.getItem(`imessage_cached_profile_${uid}`);
    if (cached) {
      return JSON.parse(cached) as UserProfile;
    }
  } catch (e) {
    // ignore
  }

  return null;
};

// Save or Update User Profile in Firestore strictly
export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
  try {
    localStorage.setItem(`imessage_cached_profile_${profile.uid}`, JSON.stringify(profile));
  } catch (e) {
    // ignore
  }

  const cleanData = cleanFirestoreData({
    ...profile,
    fullName: profile.displayName || 'iMessage User',
    username: profile.handle || '@user',
    phoneNumber: profile.phoneNumber || '',
    createdAt: profile.createdAt || Date.now()
  });

  try {
    await setDoc(doc(db, 'users', profile.uid), cleanData, { merge: true });
  } catch (err) {
    console.warn('Saved user profile locally (Firestore write offline/deferred):', err);
  }
};

// Fetch all registered users in Firebase
export const getAllRegisteredUsers = async (): Promise<UserProfile[]> => {
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map(d => mapUserDataToProfile(d.id, d.data()));
  } catch (err) {
    console.error('Error getting registered users:', err);
    return [];
  }
};

// Subscribe to registered contacts in Firebase
export const subscribeToRegisteredUsers = (callback: (users: UserProfile[]) => void) => {
  return onSnapshot(collection(db, 'users'), (snap) => {
    const users = snap.docs.map(d => mapUserDataToProfile(d.id, d.data()));
    callback(users);
  }, (err) => {
    console.warn('Notice from users collection listener (may be offline):', err);
  });
};

// Fetch user's saved contacts subcollection
export const subscribeToUserContacts = (currentUserUid: string, callback: (contacts: UserContact[]) => void) => {
  const contactsRef = collection(db, 'users', currentUserUid, 'userContacts');
  return onSnapshot(contactsRef, (snap) => {
    const contacts = snap.docs.map(d => ({ id: d.id, ...d.data() }) as UserContact);
    callback(contacts);
  }, (err) => {
    console.warn('Notice from user contacts listener:', err);
  });
};

export const addContactForUser = async (currentUserUid: string, contact: Omit<UserContact, 'id'>) => {
  const ref = collection(db, 'users', currentUserUid, 'userContacts');
  const cleanData = cleanFirestoreData(contact);
  await addDoc(ref, cleanData);
};

export const deleteContactForUser = async (currentUserUid: string, contactDocId: string, contactUid: string) => {
  // Delete contact entry
  await deleteDoc(doc(db, 'users', currentUserUid, 'userContacts', contactDocId));

  // Purge thread messages for this user
  const threadId = getThreadId(currentUserUid, contactUid);
  const q = query(collection(db, 'messages'), where('threadId', '==', threadId));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  snap.docs.forEach(d => {
    batch.delete(d.ref);
  });
  await batch.commit();
};

// Real-time Chat Messages Listener for a specific thread
export const subscribeToThreadMessages = (
  threadId: string, 
  currentUserUid: string,
  callback: (messages: ChatMessage[]) => void
) => {
  const q = query(
    collection(db, 'messages'), 
    where('threadId', '==', threadId)
  );

  return onSnapshot(q, (snap) => {
    const msgs = snap.docs
      .map(d => ({ id: d.id, ...d.data() }) as ChatMessage)
      .filter(m => !m.deletedBy || !m.deletedBy.includes(currentUserUid))
      .sort((a, b) => a.createdAt - b.createdAt);
    
    callback(msgs);
  }, (err) => {
    console.warn('Notice from thread messages listener:', err);
  });
};

// Real-time Listener for ALL messages relevant to current user (direct & group)
export const subscribeToUserMessages = (
  currentUserUid: string,
  userGroupIds: string[] = [],
  callback: (messages: ChatMessage[]) => void
) => {
  return onSnapshot(collection(db, 'messages'), (snap) => {
    const msgs = snap.docs
      .map(d => ({ id: d.id, ...d.data() }) as ChatMessage)
      .filter(m => {
        if (m.deletedBy && m.deletedBy.includes(currentUserUid)) return false;
        const isDirectToUser = m.recipientUid === currentUserUid || m.senderUid === currentUserUid;
        const isGroupUserIsIn = userGroupIds.includes(m.threadId) || userGroupIds.includes(m.recipientUid);
        return isDirectToUser || isGroupUserIsIn;
      })
      .sort((a, b) => a.createdAt - b.createdAt);
    callback(msgs);
  }, (err) => {
    console.warn('Notice from user messages listener:', err);
  });
};

// Send a Message to Firestore with clean data stripping undefined fields
export const sendMessageToFirestore = async (messageData: Omit<ChatMessage, 'id'>): Promise<string> => {
  const readBy = messageData.readBy && messageData.readBy.length > 0 
    ? messageData.readBy 
    : [messageData.senderUid];
  const cleanData = cleanFirestoreData({
    ...messageData,
    readBy
  });
  const docRef = await addDoc(collection(db, 'messages'), cleanData);
  return docRef.id;
};

// Update Message Status in Firestore (e.g. sent -> delivered -> read)
export const updateMessageStatusInFirestore = async (messageId: string, status: 'sent' | 'delivered' | 'read', read: boolean = false) => {
  await updateDoc(doc(db, 'messages', messageId), {
    status,
    read
  });
};

// Mark all unread messages in a thread as 'read' immediately when opened (pushes currentUserUid to readBy)
export const markThreadAsReadInFirestore = async (threadId: string, currentUserUid: string) => {
  try {
    const q = query(
      collection(db, 'messages'),
      where('threadId', '==', threadId)
    );

    const snap = await getDocs(q);
    if (snap.empty) return;

    const batch = writeBatch(db);
    let updatedCount = 0;

    snap.docs.forEach(d => {
      const data = d.data() as ChatMessage;
      const readBy = Array.isArray(data.readBy) ? data.readBy : [];
      if (data.senderUid !== currentUserUid && !readBy.includes(currentUserUid)) {
        updatedCount++;
        batch.update(d.ref, {
          readBy: arrayUnion(currentUserUid),
          read: true,
          status: 'read'
        });
      }
    });

    if (updatedCount > 0) {
      await batch.commit();
    }
  } catch (err) {
    console.warn('Error marking thread as read in Firestore:', err);
  }
};

// Notification Toggle Helpers
export const toggleGlobalNotificationsInFirestore = async (uid: string, enabled: boolean): Promise<void> => {
  await updateDoc(doc(db, 'users', uid), {
    globalNotifications: enabled
  });
};

export const toggleMuteThreadInFirestore = async (uid: string, threadId: string, mute: boolean): Promise<void> => {
  const userRef = doc(db, 'users', uid);
  if (mute) {
    await updateDoc(userRef, {
      mutedThreadIds: arrayUnion(threadId)
    });
  } else {
    await updateDoc(userRef, {
      mutedThreadIds: arrayRemove(threadId)
    });
  }
};

// Delete message logic: Delete for Everyone if sender, Delete for Me (add to deletedBy) if recipient
export const deleteMessageFromFirestore = async (messageId: string, currentUserUid?: string, senderUid?: string) => {
  if (!currentUserUid) {
    await deleteDoc(doc(db, 'messages', messageId));
    return;
  }

  let msgSender = senderUid;
  if (!msgSender) {
    try {
      const snap = await getDoc(doc(db, 'messages', messageId));
      if (snap.exists()) {
        msgSender = snap.data()?.senderUid;
      }
    } catch (e) {
      console.warn("Could not fetch message details for deletion:", e);
    }
  }

  if (msgSender === currentUserUid) {
    // Delete for Everyone
    await deleteDoc(doc(db, 'messages', messageId));
  } else {
    // Delete for Me: append currentUserUid to deletedBy array
    await updateDoc(doc(db, 'messages', messageId), {
      deletedBy: arrayUnion(currentUserUid)
    });
  }
};

// Utility to generate normalized phone numbers
export const formatPhoneNumber = (phone: string): string => {
  return phone.trim().replace(/\s+/g, ' ');
};

// Create Group Chat in Firestore
export const createGroupInFirestore = async (groupData: Omit<GroupChat, 'id'>): Promise<string> => {
  const cleanData = cleanFirestoreData({
    ...groupData,
    isGroup: true,
    createdAt: groupData.createdAt || Date.now()
  });
  const docRef = await addDoc(collection(db, 'groups'), cleanData);
  return docRef.id;
};

// Update Group Chat in Firestore
export const updateGroupInFirestore = async (groupId: string, data: Partial<GroupChat>): Promise<void> => {
  const cleanData = cleanFirestoreData(data);
  await updateDoc(doc(db, 'groups', groupId), cleanData);
};

// Real-time listener for user's group chats
export const subscribeToUserGroups = (currentUserUid: string, callback: (groups: GroupChat[]) => void) => {
  const q = query(collection(db, 'groups'), where('members', 'array-contains', currentUserUid));
  return onSnapshot(q, (snap) => {
    const groups = snap.docs.map(d => ({ id: d.id, ...d.data() }) as GroupChat);
    callback(groups);
  }, (err) => {
    console.warn('Notice from groups collection listener:', err);
  });
};


export const getOrGenerateStorageNumber = async (uid: string): Promise<string> => {
  if (!uid) return '839201';
  try {
    const cached = localStorage.getItem(`storage_number_${uid}`);
    if (cached) return cached;

    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      if (data.storageNumber) {
        localStorage.setItem(`storage_number_${uid}`, data.storageNumber);
        return data.storageNumber;
      }
    }

    const newNum = Math.floor(100000 + Math.random() * 900000).toString();
    await setDoc(userRef, { storageNumber: newNum }, { merge: true });
    localStorage.setItem(`storage_number_${uid}`, newNum);
    return newNum;
  } catch (err) {
    let cached = localStorage.getItem(`storage_number_${uid}`);
    if (!cached) {
      cached = Math.floor(100000 + Math.random() * 900000).toString();
      localStorage.setItem(`storage_number_${uid}`, cached);
    }
    return cached;
  }
};

export interface StorageTransferResult {
  success: boolean;
  recipientName: string;
}

export const transferStorageItemInFirestore = async (
  senderUid: string,
  recipientStorageNumber: string,
  itemId: string,
  transferQuantity: number,
  itemData: any
): Promise<StorageTransferResult> => {
  const cleanRecipientNum = recipientStorageNumber.trim();
  if (!cleanRecipientNum) {
    throw new Error("Recipient Storage Number is required.");
  }

  // Step A (Validation): Query the users collection to find the user document matching storageNumber
  const usersRef = collection(db, 'users');
  const q = query(usersRef, where('storageNumber', '==', cleanRecipientNum));
  const userQuerySnap = await getDocs(q);

  if (userQuerySnap.empty) {
    throw new Error("Invalid Storage Number.");
  }

  const recipientUserDoc = userQuerySnap.docs[0];
  const recipientUid = recipientUserDoc.id;
  const recipientData = recipientUserDoc.data();
  const recipientName = recipientData.displayName || recipientData.handle || `User #${cleanRecipientNum}`;

  if (recipientUid === senderUid) {
    throw new Error("Cannot transfer items to your own Storage Number.");
  }

  // Step B & C & D: Run Firestore Transaction for safe atomic database transfer
  await runTransaction(db, async (transaction) => {
    // Step B (Deduction): Read sender's specific storage item
    const senderItemRef = doc(db, 'users', senderUid, 'storage', itemId);
    const senderItemSnap = await transaction.get(senderItemRef);

    let senderCurrentQty = itemData.quantity ?? itemData.units ?? 1;
    if (senderItemSnap.exists()) {
      const sData = senderItemSnap.data();
      senderCurrentQty = sData.quantity ?? sData.units ?? senderCurrentQty;
    }

    if (senderCurrentQty < transferQuantity) {
      throw new Error(`Insufficient units available. You own ${senderCurrentQty} units.`);
    }

    const nextSenderQty = senderCurrentQty - transferQuantity;

    // Step C (Zero-Unit Cleanup): If subtracting quantity brings sender's item units to 0, queue deleteDoc
    if (nextSenderQty <= 0) {
      transaction.delete(senderItemRef);
    } else {
      transaction.set(senderItemRef, {
        ...itemData,
        quantity: nextSenderQty,
        units: nextSenderQty,
        updatedAt: Date.now()
      }, { merge: true });
    }

    // Step D (Addition): Check if recipient already has this exact item in their storage
    const recipientItemRef = doc(db, 'users', recipientUid, 'storage', itemId);
    const recipientItemSnap = await transaction.get(recipientItemRef);

    if (recipientItemSnap.exists()) {
      const rData = recipientItemSnap.data();
      const recCurrentQty = rData.quantity ?? rData.units ?? 0;
      transaction.update(recipientItemRef, {
        quantity: recCurrentQty + transferQuantity,
        units: recCurrentQty + transferQuantity,
        updatedAt: Date.now()
      });
    } else {
      transaction.set(recipientItemRef, {
        id: itemId,
        name: itemData.name,
        category: itemData.category || 'General',
        quantity: transferQuantity,
        units: transferQuantity,
        usdPrice: itemData.usdPrice || 0,
        price: itemData.price || 0,
        paidPriceText: itemData.paidPriceText || `$${itemData.usdPrice || 0}`,
        purchasePrice: itemData.purchasePrice || itemData.usdPrice || 0,
        purchaseCurrency: itemData.purchaseCurrency || 'USD',
        image: itemData.image || '',
        description: itemData.description || '',
        purchaseDate: new Date().toLocaleDateString(),
        createdAt: Date.now()
      });
    }
  });

  return { success: true, recipientName };
};

