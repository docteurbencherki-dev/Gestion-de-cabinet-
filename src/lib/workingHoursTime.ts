export interface WorkingHoursRange {
  startHour: number;
  endHour: number;
}

export interface ParsedTimeValue {
  hour: number;
  minute: number;
}

export const DEFAULT_WORKING_START_HOUR = 8;
export const DEFAULT_WORKING_END_HOUR = 22;

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/;

function clampInteger(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

function parseOptionalHour(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'string' && raw.trim() === '') return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return null;
  return parsed;
}

export function padTimeUnit(value: number): string {
  return String(clampInteger(value, 0, 99)).padStart(2, '0');
}

export function formatTimeValue(hour: number, minute: number): string {
  return `${padTimeUnit(clampInteger(hour, 0, 23))}:${padTimeUnit(clampInteger(minute, 0, 59))}`;
}

export function parseTimeValue(raw: string | null | undefined): ParsedTimeValue | null {
  if (!raw || typeof raw !== 'string') return null;
  const match = TIME_PATTERN.exec(raw.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export function parseSavedWorkingHours(
  savedStart: string | number | null | undefined,
  savedEnd: string | number | null | undefined,
  defaultStart = DEFAULT_WORKING_START_HOUR,
  defaultEnd = DEFAULT_WORKING_END_HOUR,
): WorkingHoursRange {
  const safeDefaultStart = clampInteger(defaultStart, 0, 23);
  const safeDefaultEnd = clampInteger(defaultEnd, safeDefaultStart + 1, 24);

  const parsedStart = parseOptionalHour(savedStart);
  const parsedEnd = parseOptionalHour(savedEnd);

  const startHour =
    parsedStart !== null && parsedStart >= 0 && parsedStart <= 23
      ? parsedStart
      : safeDefaultStart;

  let endHour =
    parsedEnd !== null && parsedEnd >= 1 && parsedEnd <= 24
      ? parsedEnd
      : safeDefaultEnd;

  if (endHour <= startHour) {
    endHour = Math.min(24, startHour + 1);
  }

  return { startHour, endHour };
}

export function normalizeWorkingHoursChange(
  nextStart: number,
  nextEnd: number,
  changed: 'start' | 'end',
): WorkingHoursRange {
  let startHour = clampInteger(nextStart, 0, 23);
  let endHour = clampInteger(nextEnd, 1, 24);

  if (endHour <= startHour) {
    if (changed === 'start') {
      endHour = Math.min(24, startHour + 1);
    } else {
      startHour = Math.max(0, endHour - 1);
    }
  }

  return { startHour, endHour };
}

export function getWorkingHoursList(startHour: number, endHour: number): number[] {
  const range = parseSavedWorkingHours(startHour, endHour);
  const maxSelectableHour = Math.min(range.endHour, 23);
  const hours: number[] = [];
  for (let h = range.startHour; h <= maxSelectableHour; h += 1) {
    hours.push(h);
  }
  return hours;
}

export function getWorkingMinutesForHour(
  hour: number,
  startHour: number,
  endHour: number,
): number[] {
  if (!Number.isInteger(hour)) return [];
  const range = parseSavedWorkingHours(startHour, endHour);
  const maxSelectableHour = Math.min(range.endHour, 23);
  if (hour < range.startHour || hour > maxSelectableHour) return [];

  if (hour === range.endHour && range.endHour < 24) {
    return [0];
  }

  const minutes: number[] = [];
  for (let m = 0; m < 60; m += 1) {
    minutes.push(m);
  }
  return minutes;
}

export function isTimeWithinWorkingHours(
  raw: string | null | undefined,
  startHour: number,
  endHour: number,
): boolean {
  const parsed = parseTimeValue(raw);
  if (!parsed) return false;
  const allowedMinutes = getWorkingMinutesForHour(parsed.hour, startHour, endHour);
  return allowedMinutes.includes(parsed.minute);
}

export function selectWorkingHour(
  currentTime: string | null | undefined,
  nextHour: number,
  startHour: number,
  endHour: number,
): string {
  const allowedMinutes = getWorkingMinutesForHour(nextHour, startHour, endHour);
  if (allowedMinutes.length === 0) {
    return typeof currentTime === 'string' ? currentTime : '';
  }

  const parsed = parseTimeValue(currentTime);
  const minute =
    parsed && allowedMinutes.includes(parsed.minute) ? parsed.minute : allowedMinutes[0];

  return formatTimeValue(nextHour, minute);
}

export function selectWorkingMinute(
  currentTime: string | null | undefined,
  nextMinute: number,
  startHour: number,
  endHour: number,
): string {
  const hours = getWorkingHoursList(startHour, endHour);
  if (hours.length === 0) {
    return typeof currentTime === 'string' ? currentTime : '';
  }

  const parsed = parseTimeValue(currentTime);
  const baseHour = parsed && hours.includes(parsed.hour) ? parsed.hour : hours[0];
  const allowedMinutes = getWorkingMinutesForHour(baseHour, startHour, endHour);
  const minute = allowedMinutes.includes(nextMinute) ? nextMinute : allowedMinutes[0];

  return formatTimeValue(baseHour, minute);
}

export function getDefaultFallbackTime(startHour: number, endHour: number): string {
  if (isTimeWithinWorkingHours('09:00', startHour, endHour)) {
    return '09:00';
  }
  const range = parseSavedWorkingHours(startHour, endHour);
  return formatTimeValue(range.startHour, 0);
}

export function formatWorkingHoursRange(startHour: number, endHour: number): string {
  const range = parseSavedWorkingHours(startHour, endHour);
  return `${padTimeUnit(range.startHour)}:00 – ${padTimeUnit(range.endHour)}:00`;
}
