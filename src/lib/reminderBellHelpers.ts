export interface ReminderLike {
  date?: string;
  time?: string;
  status?: 'pending' | 'done' | string;
  snoozedUntil?: number;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}/;

/**
 * Formats a Date into a local calendar key (YYYY-MM-DD) without timezone shifting.
 */
export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns the effective calendar day (YYYY-MM-DD) for a reminder, ignoring hour/minute.
 * If snoozed to another day, uses that snoozed local date.
 */
export function getEffectiveReminderDateKey(reminder: ReminderLike): string | null {
  if (
    typeof reminder.snoozedUntil === 'number' &&
    Number.isFinite(reminder.snoozedUntil) &&
    reminder.snoozedUntil > 0
  ) {
    return getLocalDateKey(new Date(reminder.snoozedUntil));
  }

  const rawDate = String(reminder.date || '').trim();
  const match = rawDate.match(ISO_DATE_RE);
  return match ? match[0] : null;
}

/**
 * Checks whether a single pending reminder has reached its scheduled calendar day
 * (today or earlier), regardless of the configured hour/minute.
 */
export function isReminderDueByDay(reminder: ReminderLike, now: Date = new Date()): boolean {
  if (!reminder || reminder.status !== 'pending') return false;
  const dueDateKey = getEffectiveReminderDateKey(reminder);
  if (!dueDateKey) return false;
  const todayKey = getLocalDateKey(now);
  return dueDateKey <= todayKey;
}

/**
 * Counts how many pending reminders have reached their calendar day (today or overdue).
 */
export function countDueRemindersByDay(
  reminders: ReadonlyArray<ReminderLike> | undefined | null,
  now: Date = new Date()
): number {
  if (!Array.isArray(reminders) || reminders.length === 0) return 0;
  let count = 0;
  for (const reminder of reminders) {
    if (isReminderDueByDay(reminder, now)) {
      count += 1;
    }
  }
  return count;
}

/**
 * Checks whether a single reminder falls strictly on today's local calendar day
 * (ignoring overdue past days and future days).
 * Includes both pending and acknowledged/done reminders so today's alert count
 * stays visible and ringing in the top bar for the entire day until midnight.
 */
export function isReminderTodayOnly(reminder: ReminderLike, now: Date = new Date()): boolean {
  if (!reminder) return false;
  const dueDateKey = getEffectiveReminderDateKey(reminder);
  if (!dueDateKey) return false;
  return dueDateKey === getLocalDateKey(now);
}

/**
 * Counts how many reminders are scheduled strictly for today's local calendar day
 * (both pending and acknowledged/done), excluding past and future days.
 */
export function countRemindersTodayOnly(
  reminders: ReadonlyArray<ReminderLike> | undefined | null,
  now: Date = new Date()
): number {
  if (!Array.isArray(reminders) || reminders.length === 0) return 0;
  let count = 0;
  for (const reminder of reminders) {
    if (isReminderTodayOnly(reminder, now)) {
      count += 1;
    }
  }
  return count;
}

/**
 * Returns true if at least one pending reminder is due today or overdue by calendar day.
 */
export function hasDueReminderByDay(
  reminders: ReadonlyArray<ReminderLike> | undefined | null,
  now: Date = new Date()
): boolean {
  return countDueRemindersByDay(reminders, now) > 0;
}
