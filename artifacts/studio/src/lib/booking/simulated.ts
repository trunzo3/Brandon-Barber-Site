import { getAll, put, remove } from '@/lib/idb';
import { addDays, dayKey, pacificInstant } from '@/lib/pacific';
import { sampleAppointments } from '@/lib/samples';
import type { BookingAdapter, Reservation } from './types';

const TIMES = ['10:00', '11:15', '13:00', '14:15', '15:30', '16:45', '18:00'];
const DAYS_AHEAD = 8;

async function heldTimes(): Promise<Set<string>> {
  const reservations = await getAll<Reservation>('reservations');
  return new Set([...sampleAppointments(), ...reservations].map((item) => item.start));
}

export const simulatedBooking: BookingAdapter = {
  simulated: true,
  async listDays() {
    const held = await heldTimes();
    const today = dayKey();
    return Array.from({ length: DAYS_AHEAD }, (_, index) => {
      const key = addDays(today, index);
      const slots = TIMES.map((time) => {
        const start = pacificInstant(key, time).toISOString();
        return { start, open: !held.has(start) && Date.parse(start) > Date.now() };
      });
      return { key, slots };
    }).filter((day) => day.slots.some((slot) => slot.open));
  },
  async reserve({ start, clientName }) {
    if (Date.parse(start) <= Date.now()) throw new Error('That time has passed. Please choose another.');
    if ((await heldTimes()).has(start)) throw new Error('That time was just taken. Please choose another.');
    const reservation: Reservation = { id: crypto.randomUUID(), start, clientName };
    await put('reservations', reservation);
    return reservation;
  },
  cancel: (id) => remove('reservations', id),
};
