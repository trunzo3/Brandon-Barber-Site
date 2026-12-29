export interface BookingSlot { start: string; open: boolean }
export interface BookingDay { key: string; slots: BookingSlot[] }
export interface Reservation { id: string; start: string; clientName: string }

/** Implement this for Blismo, then change the export in ./index.ts. No screen needs to change. */
export interface BookingAdapter {
  /** True while times are for demonstration and nothing is held with the studio. */
  readonly simulated: boolean;
  listDays(): Promise<BookingDay[]>;
  reserve(request: { start: string; clientName: string }): Promise<Reservation>;
  cancel(reservationId: string): Promise<void>;
}
