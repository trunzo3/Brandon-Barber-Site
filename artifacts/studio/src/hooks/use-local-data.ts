import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { booking } from '@/lib/booking';
import { subscribe } from '@/lib/idb';
import { listAppointments, listFavorites, loadDraft, newDraft, samplesShown, saveDraft } from '@/lib/store';
import type { Draft } from '@/lib/types';

const options = { networkMode: 'always', retry: false } as const;

export const useFavorites = () =>
  useQuery({ queryKey: ['local', 'favorites'], queryFn: listFavorites, ...options });
export const useAppointments = () =>
  useQuery({ queryKey: ['local', 'appointments'], queryFn: listAppointments, ...options });
export const useSamplesShown = () =>
  useQuery({ queryKey: ['local', 'settings'], queryFn: samplesShown, ...options });
export const useBookingDays = () =>
  useQuery({ queryKey: ['local', 'reservations'], queryFn: () => booking.listDays(), ...options });

/** Keeps every screen, in every open tab, in step with IndexedDB. */
export function useLocalSync() {
  const client = useQueryClient();
  useEffect(
    () =>
      subscribe((store) => {
        if (store === 'drafts') return;
        void client.invalidateQueries({ queryKey: ['local', store] });
        if (store === 'settings') void client.invalidateQueries({ queryKey: ['local', 'appointments'] });
      }),
    [client],
  );
}

export type UpdateDraft = (change: Partial<Draft> | ((draft: Draft) => Draft)) => void;

/** A consultation in progress, restored after a refresh. */
export function useDraft(id: string) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [storageFailed, setStorageFailed] = useState(false);
  const latest = useRef<Draft | null>(null);
  latest.current = draft;

  useEffect(() => {
    let live = true;
    setDraft(null);
    loadDraft(id)
      .then((stored) => live && setDraft(stored ?? newDraft(id)))
      .catch(() => {
        if (!live) return;
        setStorageFailed(true);
        setDraft(newDraft(id));
      });
    return () => {
      live = false;
      if (latest.current?.id === id) void saveDraft(latest.current).catch(() => undefined);
    };
  }, [id]);

  useEffect(() => {
    if (!draft) return;
    const timer = window.setTimeout(() => {
      saveDraft(draft).then(() => setStorageFailed(false), () => setStorageFailed(true));
    }, 200);
    return () => window.clearTimeout(timer);
  }, [draft]);

  const update = useCallback<UpdateDraft>((change) => {
    setDraft((now) => (now ? (typeof change === 'function' ? change(now) : { ...now, ...change }) : now));
  }, []);

  return { draft, update, storageFailed };
}
