import test from "node:test";
import assert from "node:assert/strict";
import { computeRemindersYearlyMatrix, type ReminderMatrixItem } from "./remindersMatrix";

test("computes empty matrix for year with no reminders", () => {
  const nowMs = new Date(2026, 11, 23, 8, 30, 0).getTime();
  const result = computeRemindersYearlyMatrix([], 2026, nowMs, "2026-12-23");

  assert.equal(result.months.length, 12);
  assert.equal(result.totalPending, 0);
  assert.equal(result.totalOverdue, 0);
  assert.equal(result.totalDone, 0);
  assert.equal(result.grandTotal, 0);
  assert.equal(result.todayPendingCount, 0);
  assert.equal(result.completionRate, 0);
  assert.equal(result.months[11].monthKey, "2026-12");
});

test("classifies pending, overdue, done, snoozed, and ignores other years", () => {
  const nowMs = new Date(2026, 11, 23, 9, 0, 0).getTime();
  const items: ReminderMatrixItem[] = [
    // Overdue today (08:30 < 09:00)
    { id: "1", date: "2026-12-23", time: "08:30", status: "pending" },
    // Upcoming today (10:00 > 09:00)
    { id: "2", date: "2026-12-23", time: "10:00", status: "pending" },
    // Snoozed into the future despite earlier time
    { id: "3", date: "2026-12-23", time: "08:00", status: "pending", snoozedUntil: nowMs + 600_000 },
    // Done in January
    { id: "4", date: "2026-01-15", time: "11:00", status: "done" },
    // Other year should be excluded
    { id: "5", date: "2025-12-23", time: "08:00", status: "pending" },
  ];

  const result = computeRemindersYearlyMatrix(items, 2026, nowMs, "2026-12-23");

  assert.equal(result.totalPending, 3);
  assert.equal(result.totalOverdue, 1);
  assert.equal(result.totalDone, 1);
  assert.equal(result.grandTotal, 4);
  assert.equal(result.todayPendingCount, 3);
  assert.equal(result.completionRate, 25);

  assert.equal(result.months[0].done, 1);
  assert.equal(result.months[0].total, 1);
  assert.equal(result.months[11].pending, 3);
  assert.equal(result.months[11].overdue, 1);
  assert.equal(result.months[11].total, 3);
});
