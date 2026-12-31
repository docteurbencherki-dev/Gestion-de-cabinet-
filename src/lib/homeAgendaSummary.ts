import { getLocalDateKey } from './reminderBellHelpers';

export interface HomeAppointmentLike {
  date?: string;
  time?: string;
  status?: string;
}

export interface HomeAgendaSummary {
  todayCount: number;
  nextTime: string | null;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}/;
const TIME_RE = /^(\d{1,2}):(\d{2})/;

function parseTimeToMinutes(rawTime: string | undefined): { minutes: number; formatted: string } | null {
  const trimmed = String(rawTime || '').trim();
  const match = trimmed.match(TIME_RE);
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (!Number.isInteger(hours) || !Number.isInteger(mins)) return null;
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
  return {
    minutes: hours * 60 + mins,
    formatted: `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`,
  };
}

/**
 * Computes today's non-cancelled appointment count and next upcoming time
 * in the local calendar day.
 */
export function getHomeAgendaSummary(
  appointments: ReadonlyArray<HomeAppointmentLike> | null | undefined,
  now: Date = new Date()
): HomeAgendaSummary {
  if (!Array.isArray(appointments) || appointments.length === 0) {
    return { todayCount: 0, nextTime: null };
  }

  const todayKey = getLocalDateKey(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  let todayCount = 0;
  let nextMinutes = Number.POSITIVE_INFINITY;
  let nextTime: string | null = null;

  for (const app of appointments) {
    if (!app) continue;
    const status = String(app.status || '').trim().toLowerCase();
    if (status === 'cancelled') continue;

    const rawDate = String(app.date || '').trim();
    const dateMatch = rawDate.match(ISO_DATE_RE);
    if (!dateMatch || dateMatch[0] !== todayKey) continue;

    todayCount += 1;

    if (status === 'completed') continue;
    const parsedTime = parseTimeToMinutes(app.time);
    if (parsedTime && parsedTime.minutes >= currentMinutes && parsedTime.minutes < nextMinutes) {
      nextMinutes = parsedTime.minutes;
      nextTime = parsedTime.formatted;
    }
  }

  return { todayCount, nextTime };
}

/**
 * Formats the today's appointment summary exclusively in French.
 */
export function formatHomeAgendaSummaryFr(summary: HomeAgendaSummary): string {
  const { todayCount, nextTime } = summary;
  if (todayCount <= 0) {
    return "Aucun rendez-vous aujourd'hui";
  }
  const base = `${todayCount.toLocaleString('fr-FR')} rendez-vous aujourd'hui`;
  return nextTime ? `${base} · Prochain à ${nextTime}` : base;
}
