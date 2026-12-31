export interface DatesSetGuardInput {
  eventViewType: string;
  expectedView: string | null;
  liveViewType: string | null;
}

/**
 * Returns true only when a FullCalendar `datesSet` event matches both any
 * in-flight requested view transition and FullCalendar's current live view.
 * Prevents stale queued `datesSet` callbacks (where `arg.view.type` is frozen
 * on the older `ViewImpl`) from snapping React back to the previous view.
 */
export function shouldApplyDatesSet({
  eventViewType,
  expectedView,
  liveViewType,
}: DatesSetGuardInput): boolean {
  if (!eventViewType) return false;
  if (expectedView && eventViewType !== expectedView) return false;
  if (liveViewType && eventViewType !== liveViewType) return false;
  return true;
}

export function buildWeekDaysFromStart(start: Date): Date[] {
  const days: Date[] = [];
  const base = new Date(start);
  base.setHours(12, 0, 0, 0);
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    days.push(d);
  }
  return days;
}

export function buildWeekDaysForDate(date: Date, firstDayOfWeek: number): Date[] {
  const base = new Date(date);
  base.setHours(12, 0, 0, 0);
  const diff = (base.getDay() - firstDayOfWeek + 7) % 7;
  const start = new Date(base);
  start.setDate(base.getDate() - diff);
  return buildWeekDaysFromStart(start);
}

export function areCalendarDaysEqual(a: Date[], b: Date[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (
      a[i].getFullYear() !== b[i].getFullYear() ||
      a[i].getMonth() !== b[i].getMonth() ||
      a[i].getDate() !== b[i].getDate()
    ) {
      return false;
    }
  }
  return true;
}

export function isScindeOverlayView(view: string, modeScindeEnabled: boolean): boolean {
  return modeScindeEnabled && (view === 'timeGridWeek' || view === 'timeGridDay');
}
