import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, ensureFirebaseAuth } from './firebase';

export const FB_CLOUD_ADS_COLLECTION = 'fb_cloud_ads';
export const FB_CLOUD_THREADS_COLLECTION = 'fb_cloud_threads';

export interface CloudBusinessAd {
  cloudAdId: string;
  localAdId: string;
  advertiserAccountId: string;
  advertiserName: string;
  advertiserPageId?: string;
  postText: string;
  country: string;
  dailyBudgetNGN: number;
  status: 'active' | 'paused' | 'completed';
  createdAt: number;
  endsAt: number | null;
}

export interface CloudAdChatMessage {
  id: string;
  sender: 'viewer' | 'advertiser';
  text: string;
  timestamp: number;
}

export interface CloudAdThread {
  threadId: string;
  cloudAdId: string;
  advertiserAccountId: string;
  advertiserName: string;
  viewerAccountId: string;
  viewerName: string;
  viewerCountry: string;
  postSnippet: string;
  updatedAt: number;
  messages: CloudAdChatMessage[];
}

export async function publishCloudBusinessAd(ad: CloudBusinessAd): Promise<boolean> {
  try {
    await ensureFirebaseAuth();
    await setDoc(doc(db, FB_CLOUD_ADS_COLLECTION, ad.cloudAdId), ad, { merge: true });
    return true;
  } catch {
    return false;
  }
}

export async function updateCloudBusinessAdStatus(
  cloudAdId: string,
  status: 'active' | 'paused' | 'completed'
): Promise<void> {
  try {
    await ensureFirebaseAuth();
    await setDoc(doc(db, FB_CLOUD_ADS_COLLECTION, cloudAdId), { status }, { merge: true });
  } catch {
    // ignore offline errors
  }
}

export async function deleteCloudBusinessAd(cloudAdId: string): Promise<void> {
  try {
    await ensureFirebaseAuth();
    await deleteDoc(doc(db, FB_CLOUD_ADS_COLLECTION, cloudAdId));
  } catch {
    // ignore offline errors
  }
}

export function subscribeActiveCloudBusinessAds(
  callback: (ads: CloudBusinessAd[]) => void
): () => void {
  const q = query(
    collection(db, FB_CLOUD_ADS_COLLECTION),
    where('status', '==', 'active')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudBusinessAd[] = [];
      snap.forEach((d) => {
        const data = d.data() as CloudBusinessAd;
        if (data && data.cloudAdId) items.push(data);
      });
      items.sort((a, b) => (b.dailyBudgetNGN || 0) - (a.dailyBudgetNGN || 0));
      callback(items);
    },
    () => callback([])
  );
}

export function makeCloudThreadId(cloudAdId: string, viewerAccountId: string): string {
  return `cthr_${cloudAdId}_${viewerAccountId}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

export async function sendCloudAdMessage(params: {
  ad: CloudBusinessAd;
  viewerAccountId: string;
  viewerName: string;
  viewerCountry: string;
  sender: 'viewer' | 'advertiser';
  text: string;
  existingMessages?: CloudAdChatMessage[];
}): Promise<CloudAdThread | null> {
  const clean = params.text.trim();
  if (!clean) return null;
  const threadId = makeCloudThreadId(params.ad.cloudAdId, params.viewerAccountId);
  const now = Date.now();
  const nextMsg: CloudAdChatMessage = {
    id: `cmsg_${now}_${Math.random().toString(36).slice(2, 6)}`,
    sender: params.sender,
    text: clean,
    timestamp: now,
  };
  const thread: CloudAdThread = {
    threadId,
    cloudAdId: params.ad.cloudAdId,
    advertiserAccountId: params.ad.advertiserAccountId,
    advertiserName: params.ad.advertiserName,
    viewerAccountId: params.viewerAccountId,
    viewerName: params.viewerName,
    viewerCountry: params.viewerCountry,
    postSnippet: (params.ad.postText || 'Sponsored Post').slice(0, 60),
    updatedAt: now,
    messages: [...(params.existingMessages || []), nextMsg].slice(-120),
  };
  try {
    await ensureFirebaseAuth();
    await setDoc(doc(db, FB_CLOUD_THREADS_COLLECTION, threadId), thread, { merge: true });
    return thread;
  } catch {
    return null;
  }
}

export async function appendCloudThreadReply(params: {
  thread: CloudAdThread;
  sender: 'viewer' | 'advertiser';
  text: string;
}): Promise<void> {
  const clean = params.text.trim();
  if (!clean) return;
  const now = Date.now();
  const nextMsg: CloudAdChatMessage = {
    id: `cmsg_${now}_${Math.random().toString(36).slice(2, 6)}`,
    sender: params.sender,
    text: clean,
    timestamp: now,
  };
  const updated: CloudAdThread = {
    ...params.thread,
    updatedAt: now,
    messages: [...(params.thread.messages || []), nextMsg].slice(-120),
  };
  try {
    await ensureFirebaseAuth();
    await setDoc(doc(db, FB_CLOUD_THREADS_COLLECTION, params.thread.threadId), updated, {
      merge: true,
    });
  } catch {
    // ignore
  }
}

export function subscribeCloudThreadsForAdvertiser(
  advertiserAccountId: string,
  callback: (threads: CloudAdThread[]) => void
): () => void {
  const q = query(
    collection(db, FB_CLOUD_THREADS_COLLECTION),
    where('advertiserAccountId', '==', advertiserAccountId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CloudAdThread[] = [];
      snap.forEach((d) => {
        const data = d.data() as CloudAdThread;
        if (data && data.threadId) list.push(data);
      });
      list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      callback(list);
    },
    () => callback([])
  );
}

export function subscribeSingleCloudThread(
  threadId: string,
  callback: (thread: CloudAdThread | null) => void
): () => void {
  return onSnapshot(
    doc(db, FB_CLOUD_THREADS_COLLECTION, threadId),
    (snap) => {
      callback(snap.exists() ? (snap.data() as CloudAdThread) : null);
    },
    () => callback(null)
  );
}
