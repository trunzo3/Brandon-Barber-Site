import type { BookingAdapter } from './types';
import { simulatedBooking } from './simulated';

export type { BookingDay, BookingSlot, Reservation } from './types';
/** The single place to swap in the Blismo adapter. */
export const booking: BookingAdapter = simulatedBooking;
