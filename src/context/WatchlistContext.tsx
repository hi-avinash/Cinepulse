import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  deleteWatchlistItem,
  subscribeWatchlist,
  upsertWatchlistItem,
} from '../services/firestoreService';
import { getShowPoster } from '../services/tvmazeApi';
import type { TvShow, WatchlistItem, WatchStatus } from '../types/show';
import { useAuth } from './AuthContext';

interface WatchlistStats {
  total: number;
  watching: number;
  wantToWatch: number;
  completed: number;
  averageUserRating: number;
  reviewsCount: number;
}

interface WatchlistContextValue {
  items: WatchlistItem[];
  loading: boolean;
  error: string | null;
  stats: WatchlistStats;
  getItem: (showId: number) => WatchlistItem | undefined;
  saveShow: (
    show: TvShow,
    options?: Partial<Pick<WatchlistItem, 'status' | 'userRating' | 'notes'>>
  ) => Promise<void>;
  updateItem: (item: WatchlistItem) => Promise<void>;
  removeShow: (showId: number) => Promise<void>;
}

const WatchlistContext = createContext<WatchlistContextValue | null>(null);

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const uid = user.uid;
    const unsubscribe = subscribeWatchlist(
      uid,
      (nextItems) => {
        setItems(nextItems);
        setError(null);
        setLoadedUid(uid);
      },
      (err) => {
        setError(err.message);
        setLoadedUid(uid);
      }
    );

    return unsubscribe;
  }, [user]);

  const activeItems = useMemo(() => (user ? items : []), [user, items]);
  const loading = Boolean(user && loadedUid !== user.uid);
  const activeError = user ? error : null;

  const getItem = useCallback(
    (showId: number) => activeItems.find((item) => item.showId === showId),
    [activeItems]
  );

  const saveShow = useCallback(
    async (
      show: TvShow,
      options?: Partial<Pick<WatchlistItem, 'status' | 'userRating' | 'notes'>>
    ) => {
      if (!user) throw new Error('You must be signed in to modify your watchlist.');
      const existing = activeItems.find((entry) => entry.showId === show.id);
      const nextStatus: WatchStatus = options?.status ?? existing?.status ?? 'want_to_watch';
      const payload: WatchlistItem = {
        showId: show.id,
        title: show.name,
        posterUrl: getShowPoster(show.image, 'medium'),
        genres: show.genres ?? [],
        premiered: show.premiered ?? null,
        apiRating: show.rating?.average ?? null,
        status: nextStatus,
        userRating: options?.userRating ?? existing?.userRating ?? 0,
        notes: options?.notes ?? existing?.notes ?? '',
        updatedAt: new Date().toISOString(),
      };
      await upsertWatchlistItem(user.uid, payload);
    },
    [user, activeItems]
  );

  const updateItem = useCallback(
    async (item: WatchlistItem) => {
      if (!user) throw new Error('You must be signed in to update your watchlist.');
      await upsertWatchlistItem(user.uid, {
        ...item,
        updatedAt: new Date().toISOString(),
      });
    },
    [user]
  );

  const removeShow = useCallback(
    async (showId: number) => {
      if (!user) throw new Error('You must be signed in to remove shows.');
      await deleteWatchlistItem(user.uid, showId);
    },
    [user]
  );

  const stats = useMemo<WatchlistStats>(() => {
    const rated = activeItems.filter((item) => item.userRating > 0);
    const sumRatings = rated.reduce((acc, item) => acc + item.userRating, 0);
    return {
      total: activeItems.length,
      watching: activeItems.filter((i) => i.status === 'watching').length,
      wantToWatch: activeItems.filter((i) => i.status === 'want_to_watch').length,
      completed: activeItems.filter((i) => i.status === 'completed').length,
      averageUserRating: rated.length > 0 ? Number((sumRatings / rated.length).toFixed(1)) : 0,
      reviewsCount: activeItems.filter((i) => i.notes.trim().length > 0).length,
    };
  }, [activeItems]);

  const value = useMemo<WatchlistContextValue>(
    () => ({
      items: activeItems,
      loading,
      error: activeError,
      stats,
      getItem,
      saveShow,
      updateItem,
      removeShow,
    }),
    [activeItems, loading, activeError, stats, getItem, saveShow, updateItem, removeShow]
  );

  return <WatchlistContext.Provider value={value}>{children}</WatchlistContext.Provider>;
}

export function useWatchlist() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlist must be used inside WatchlistProvider');
  return ctx;
}
