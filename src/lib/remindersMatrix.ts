export interface ReminderMatrixItem {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: "pending" | "done";
  snoozedUntil?: number;
}

export interface MonthReminderBucket {
  monthIndex: number; // 0..11
  monthKey: string; // YYYY-MM
  pending: number;
  overdue: number;
  done: number;
  total: number;
}

export interface RemindersYearlyMatrix {
  year: number;
  months: MonthReminderBucket[];
  totalPending: number;
  totalOverdue: number;
  totalDone: number;
  grandTotal: number;
  todayPendingCount: number;
  completionRate: number; // 0..100 integer
}

export const getReminderEffectiveTimestamp = (reminder: ReminderMatrixItem): number => {
  if (reminder.snoozedUntil && Number.isFinite(reminder.snoozedUntil)) {
    return reminder.snoozedUntil;
  }
  const [y, m, d] = (reminder.date || "").split("-").map(Number);
  const [hh, mm] = (reminder.time || "09:00").split(":").map(Number);
  if (!y || !m || !d) return Number.MAX_SAFE_INTEGER;
  return new Date(y, m - 1, d, Number.isNaN(hh) ? 9 : hh, Number.isNaN(mm) ? 0 : mm, 0, 0).getTime();
};

export function computeRemindersYearlyMatrix(
  reminders: ReminderMatrixItem[],
  year: number,
  nowMs: number = Date.now(),
  todayDateStr?: string
): RemindersYearlyMatrix {
  const yearPrefix = `${year}-`;
  const nowDate = new Date(nowMs);
  const resolvedToday =
    todayDateStr ||
    `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, "0")}-${String(nowDate.getDate()).padStart(2, "0")}`;

  const months: MonthReminderBucket[] = Array.from({ length: 12 }, (_, idx) => ({
    monthIndex: idx,
    monthKey: `${year}-${String(idx + 1).padStart(2, "0")}`,
    pending: 0,
    overdue: 0,
    done: 0,
    total: 0,
  }));

  let totalPending = 0;
  let totalOverdue = 0;
  let totalDone = 0;
  let todayPendingCount = 0;

  for (const r of reminders) {
    if (!r || !r.date || !r.date.startsWith(yearPrefix)) continue;
    const monthNum = parseInt(r.date.slice(5, 7), 10);
    if (!Number.isFinite(monthNum) || monthNum < 1 || monthNum > 12) continue;

    const bucket = months[monthNum - 1];
    bucket.total += 1;

    if (r.status === "done") {
      bucket.done += 1;
      totalDone += 1;
    } else {
      bucket.pending += 1;
      totalPending += 1;
      if (r.date === resolvedToday) {
        todayPendingCount += 1;
      }
      if (getReminderEffectiveTimestamp(r) <= nowMs) {
        bucket.overdue += 1;
        totalOverdue += 1;
      }
    }
  }

  const grandTotal = totalPending + totalDone;
  const completionRate = grandTotal > 0 ? Math.round((totalDone / grandTotal) * 100) : 0;

  return {
    year,
    months,
    totalPending,
    totalOverdue,
    totalDone,
    grandTotal,
    todayPendingCount,
    completionRate,
  };
}
