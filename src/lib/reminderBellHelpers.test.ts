import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getLocalDateKey,
  getEffectiveReminderDateKey,
  isReminderDueByDay,
  countDueRemindersByDay,
  isReminderTodayOnly,
  countRemindersTodayOnly,
  hasDueReminderByDay,
} from './reminderBellHelpers';

describe('reminderBellHelpers', () => {
  // Local noon on Dec 28, 2026
  const now = new Date(2026, 11, 28, 12, 0, 0);

  it('formats local date keys as YYYY-MM-DD', () => {
    assert.equal(getLocalDateKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
    assert.equal(getLocalDateKey(now), '2026-12-28');
  });

  it('triggers for today regardless of whether the hour is in the future or past', () => {
    assert.equal(
      isReminderDueByDay({ date: '2026-12-28', time: '23:59', status: 'pending' }, now),
      true
    );
    assert.equal(
      isReminderDueByDay({ date: '2026-12-28', time: '00:01', status: 'pending' }, now),
      true
    );
  });

  it('triggers for past/overdue dates and ignores future dates', () => {
    assert.equal(
      isReminderDueByDay({ date: '2026-12-27', time: '23:59', status: 'pending' }, now),
      true
    );
    assert.equal(
      isReminderDueByDay({ date: '2026-12-29', time: '00:01', status: 'pending' }, now),
      false
    );
    assert.equal(
      isReminderDueByDay({ date: '2027-01-01', time: '09:00', status: 'pending' }, now),
      false
    );
  });

  it('ignores completed reminders and invalid dates', () => {
    assert.equal(
      isReminderDueByDay({ date: '2026-12-28', time: '09:00', status: 'done' }, now),
      false
    );
    assert.equal(
      isReminderDueByDay({ date: '', time: '09:00', status: 'pending' }, now),
      false
    );
    assert.equal(
      isReminderDueByDay({ date: 'invalid', status: 'pending' }, now),
      false
    );
  });

  it('respects snoozedUntil calendar day when present', () => {
    const snoozedTomorrow = new Date(2026, 11, 29, 8, 0, 0).getTime();
    const snoozedLaterToday = new Date(2026, 11, 28, 22, 30, 0).getTime();

    assert.equal(
      getEffectiveReminderDateKey({ date: '2026-12-28', snoozedUntil: snoozedTomorrow }),
      '2026-12-29'
    );
    assert.equal(
      isReminderDueByDay(
        { date: '2026-12-28', time: '09:00', status: 'pending', snoozedUntil: snoozedTomorrow },
        now
      ),
      false
    );
    assert.equal(
      isReminderDueByDay(
        { date: '2026-12-28', time: '09:00', status: 'pending', snoozedUntil: snoozedLaterToday },
        now
      ),
      true
    );
  });

  it('counts and reports mixed reminder lists accurately', () => {
    const reminders = [
      { date: '2026-12-27', time: '18:00', status: 'pending' as const },
      { date: '2026-12-28', time: '23:45', status: 'pending' as const },
      { date: '2026-12-28', time: '08:00', status: 'done' as const },
      { date: '2026-12-29', time: '08:00', status: 'pending' as const },
    ];
    assert.equal(countDueRemindersByDay(reminders, now), 2);
    assert.equal(hasDueReminderByDay(reminders, now), true);
    assert.equal(hasDueReminderByDay([{ date: '2026-12-29', status: 'pending' }], now), false);
    assert.equal(hasDueReminderByDay([], now), false);
  });

  it('counts strictly today-only reminders all day even after viewed/done and clears the next day', () => {
    const snoozedToday = new Date(2026, 11, 28, 20, 0, 0).getTime();
    const snoozedTomorrow = new Date(2026, 11, 29, 9, 0, 0).getTime();
    const nextDayMorning = new Date(2026, 11, 29, 0, 1, 0);
    const reminders = [
      { date: '2026-12-27', time: '10:00', status: 'pending' as const },
      { date: '2026-12-28', time: '08:00', status: 'pending' as const },
      { date: '2026-12-28', time: '23:55', status: 'pending' as const },
      { date: '2026-12-28', time: '09:00', status: 'done' as const },
      { date: '2026-12-27', time: '12:00', status: 'pending' as const, snoozedUntil: snoozedToday },
      { date: '2026-12-28', time: '12:00', status: 'pending' as const, snoozedUntil: snoozedTomorrow },
      { date: '2026-12-29', time: '09:00', status: 'pending' as const },
      { date: '', status: 'pending' as const },
    ];
    assert.equal(isReminderTodayOnly(reminders[0], now), false);
    assert.equal(isReminderTodayOnly(reminders[1], now), true);
    assert.equal(isReminderTodayOnly(reminders[3], now), true); // viewed/done stays active all day today
    assert.equal(isReminderTodayOnly(reminders[4], now), true);
    assert.equal(isReminderTodayOnly(reminders[5], now), false);
    assert.equal(countRemindersTodayOnly(reminders, now), 4);
    assert.equal(isReminderTodayOnly(reminders[3], nextDayMorning), false); // disappears next day
    assert.equal(countRemindersTodayOnly(reminders, nextDayMorning), 2); // only tomorrow's 2 reminders remain
    assert.equal(countRemindersTodayOnly([], now), 0);
  });
});
