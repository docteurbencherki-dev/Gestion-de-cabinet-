export interface ReminderOffsetPreview {
  dateKey: string;
  weekday: string;
  shortDate: string;
  fullLabel: string;
  days: number;
}

const FR_WEEKDAYS = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
] as const;

export const MAX_REMINDER_OFFSET_DAYS = 3650;

/**
 * Formats a local Date instance as YYYY-MM-DD without timezone shifting.
 */
export function formatDateKeyLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a local Date instance as DD/MM/YYYY.
 */
export function formatShortDateFr(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Adds a whole number of calendar days to a local Date safely (no UTC shift or DST drift).
 */
export function addDaysToLocalDate(baseDate: Date, days: number): Date {
  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + Math.trunc(days),
    12,
    0,
    0,
    0
  );
}

/**
 * Parses a user-entered integer day count (0..3650). Returns null if empty or invalid.
 */
export function parseReminderDaysInput(raw: string): number | null {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_REMINDER_OFFSET_DAYS) {
    return null;
  }
  return parsed;
}

/**
 * Computes the target date and French weekday preview for a given day offset from baseDate.
 */
export function getReminderOffsetPreviewFr(
  days: number,
  baseDate: Date = new Date()
): ReminderOffsetPreview {
  const safeDays = Math.max(0, Math.min(MAX_REMINDER_OFFSET_DAYS, Math.trunc(days)));
  const target = addDaysToLocalDate(baseDate, safeDays);
  const weekday = FR_WEEKDAYS[target.getDay()] || '';
  const shortDate = formatShortDateFr(target);
  return {
    dateKey: formatDateKeyLocal(target),
    weekday,
    shortDate,
    fullLabel: `${weekday} ${shortDate}`,
    days: safeDays,
  };
}

/**
 * Returns the whole number of local calendar days from baseDate to a YYYY-MM-DD dateKey.
 * Returns null if dateKey is invalid.
 */
export function diffDaysFromToday(
  dateKey: string,
  baseDate: Date = new Date()
): number | null {
  const match = String(dateKey || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const targetMid = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const baseMid = Date.UTC(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  return Math.round((targetMid - baseMid) / 86400000);
}
