import { format } from 'date-fns';

/** Today as YYYY-MM-DD in the user's own time zone (toISOString would use UTC). */
export function todayISO(now = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}

/** Show an API date. Parsed as local time, so it never shifts to the day before. */
export function formatDate(isoDate: string, pattern = 'PPP'): string {
  return format(new Date(`${isoDate}T00:00:00`), pattern);
}
