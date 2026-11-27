import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import type { UserProfile, WatchlistItem } from '../types/show';

const DEMO_PROFILE_PREFIX = 'cinepulse_demo_profile_';
const DEMO_WATCHLIST_PREFIX = 'cinepulse_demo_watchlist_';

const demoWatchlistListeners = new Map<string, Set<(items: WatchlistItem[]) => void>>();

function notifyDemoWatchlist(uid: string, items: WatchlistItem[]) {
  const listeners = demoWatchlistListeners.get(uid);
  if (!listeners) return;
  listeners.forEach((cb) => cb(items));
}

async function readDemoWatchlist(uid: string): Promise<WatchlistItem[]> {
  const raw = await AsyncStorage.getItem(`${DEMO_WATCHLIST_PREFIX}${uid}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as WatchlistItem[];
    return parsed.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', profile.uid), profile, { merge: true });
    return;
  }
  await AsyncStorage.setItem(`${DEMO_PROFILE_PREFIX}${profile.uid}`, JSON.stringify(profile));
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  }
  const raw = await AsyncStorage.getItem(`${DEMO_PROFILE_PREFIX}${uid}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function subscribeWatchlist(
  uid: string,
  onUpdate: (items: WatchlistItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const watchlistRef = collection(db, 'users', uid, 'watchlist');
    const q = query(watchlistRef, orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const items: WatchlistItem[] = snapshot.docs.map((d) => d.data() as WatchlistItem);
        onUpdate(items);
      },
      (err) => {
        onError?.(err);
      }
    );
  }

  let active = true;
  if (!demoWatchlistListeners.has(uid)) {
    demoWatchlistListeners.set(uid, new Set());
  }
  const bucket = demoWatchlistListeners.get(uid)!;
  bucket.add(onUpdate);

  readDemoWatchlist(uid)
    .then((items) => {
      if (active) onUpdate(items);
    })
    .catch((err) => onError?.(err instanceof Error ? err : new Error(String(err))));

  return () => {
    active = false;
    bucket.delete(onUpdate);
  };
}

export async function upsertWatchlistItem(uid: string, item: WatchlistItem): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', uid, 'watchlist', String(item.showId)), item, { merge: true });
    return;
  }
  const current = await readDemoWatchlist(uid);
  const filtered = current.filter((entry) => entry.showId !== item.showId);
  const updated = [item, ...filtered].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  await AsyncStorage.setItem(`${DEMO_WATCHLIST_PREFIX}${uid}`, JSON.stringify(updated));
  notifyDemoWatchlist(uid, updated);
}

export async function deleteWatchlistItem(uid: string, showId: number): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'users', uid, 'watchlist', String(showId)));
    return;
  }
  const current = await readDemoWatchlist(uid);
  const updated = current.filter((entry) => entry.showId !== showId);
  await AsyncStorage.setItem(`${DEMO_WATCHLIST_PREFIX}${uid}`, JSON.stringify(updated));
  notifyDemoWatchlist(uid, updated);
}
