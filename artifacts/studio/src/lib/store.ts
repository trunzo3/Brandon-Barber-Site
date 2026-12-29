import { booking } from '@/lib/booking';
import { getAll, getOne, put, remove } from '@/lib/idb';
import { sampleAppointments } from '@/lib/samples';
import type { Appointment, Draft, Favorite } from '@/lib/types';

export const newDraft = (id: string): Draft => ({
  id, session: crypto.randomUUID(), stage: 'photo', question: 0, photo: null, answers: {},
  report: null, looks: [], current: {}, activeStyle: 0, appointmentId: null,
});

export const loadDraft = (id: string) => getOne<Draft>('drafts', id);
export const saveDraft = (draft: Draft) => put('drafts', draft);

export async function listFavorites(): Promise<Favorite[]> {
  return (await getAll<Favorite>('favorites')).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export const saveFavorite = (favorite: Favorite) => put('favorites', favorite);
export const removeFavorite = (id: string) => remove('favorites', id);

export async function samplesShown(): Promise<boolean> {
  return (await getOne<{ id: string; value: boolean }>('settings', 'samples'))?.value ?? true;
}
export const setSamplesShown = (value: boolean) => put('settings', { id: 'samples', value });

/** Stored records plus sample clients. An in-chair update to a sample is stored over the original. */
export async function listAppointments(): Promise<Appointment[]> {
  const [stored, showSamples] = await Promise.all([getAll<Appointment>('appointments'), samplesShown()]);
  const byId = new Map(stored.map((item) => [item.id, item]));
  const samples = showSamples
    ? sampleAppointments().map((sample) => {
        const edited = byId.get(sample.id);
        return edited ? { ...edited, start: sample.start } : sample;
      })
    : [];
  return [...stored.filter((item) => item.source !== 'sample'), ...samples].sort((a, b) =>
    a.start.localeCompare(b.start),
  );
}
export const saveAppointment = (appointment: Appointment) => put('appointments', appointment);
export async function removeAppointment(appointment: Appointment): Promise<void> {
  await remove('appointments', appointment.id);
  if (appointment.reservationId) await booking.cancel(appointment.reservationId);
}
