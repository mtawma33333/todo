import { format as dateFnsFormat } from "date-fns";

/**
 * Display format for Task dates: `2024-01-15 09:00` (local timezone).
 *
 * Accepts Date or string: Eden types date fields as Date, but the JSON
 * client does not revive ISO strings into Date objects, so runtime values
 * are ISO strings. Normalize before formatting.
 */
export function formatDate(date: Date | string): string {
  return dateFnsFormat(new Date(date), "yyyy-MM-dd HH:mm");
}

/** Estimated effort in minutes as `Xh Ym`, `Xh`, or `Ym` (90 → `1h 30m`). */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}
