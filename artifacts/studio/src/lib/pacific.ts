/** Appointment times are always Sacramento time, wherever the browser is. */
export const STUDIO_ZONE = 'America/Los_Angeles';

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: STUDIO_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});

export const dayKey = (date: Date | string = new Date()) => dayFormat.format(new Date(date));

export function addDays(key: string, days: number): string {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function offsetAt(ms: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: STUDIO_ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric',
  }).formatToParts(ms);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - ms;
}

/** "2025-06-03" and "13:15" in Sacramento, as an exact instant. */
export function pacificInstant(key: string, time: string): Date {
  const wall = Date.parse(`${key}T${time}:00Z`);
  const guess = wall - offsetAt(wall);
  return new Date(wall - offsetAt(guess));
}

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: STUDIO_ZONE, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));

export const formatDay = (key: string, style: 'long' | 'short' = 'long') =>
  new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC', weekday: style, month: style, day: 'numeric',
  }).format(new Date(`${key}T12:00:00Z`));

export function relativeDay(key: string): string {
  const today = dayKey();
  if (key === today) return 'Today';
  if (key === addDays(today, 1)) return 'Tomorrow';
  return formatDay(key);
}
