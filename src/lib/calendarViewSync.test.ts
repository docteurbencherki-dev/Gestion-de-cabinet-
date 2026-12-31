import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areCalendarDaysEqual,
  buildWeekDaysForDate,
  buildWeekDaysFromStart,
  isScindeOverlayView,
  shouldApplyDatesSet,
} from './calendarViewSync';

test('shouldApplyDatesSet rejects stale week callback after switching to day', () => {
  assert.equal(
    shouldApplyDatesSet({
      eventViewType: 'timeGridWeek',
      expectedView: 'timeGridDay',
      liveViewType: 'timeGridDay',
    }),
    false
  );
  assert.equal(
    shouldApplyDatesSet({
      eventViewType: 'timeGridWeek',
      expectedView: 'timeGridDay',
      liveViewType: 'timeGridWeek',
    }),
    false
  );
  assert.equal(
    shouldApplyDatesSet({
      eventViewType: 'timeGridWeek',
      expectedView: null,
      liveViewType: 'timeGridDay',
    }),
    false
  );
});

test('shouldApplyDatesSet accepts matching view transitions and idle updates', () => {
  assert.equal(
    shouldApplyDatesSet({
      eventViewType: 'timeGridDay',
      expectedView: 'timeGridDay',
      liveViewType: 'timeGridDay',
    }),
    true
  );
  assert.equal(
    shouldApplyDatesSet({
      eventViewType: 'timeGridWeek',
      expectedView: null,
      liveViewType: 'timeGridWeek',
    }),
    true
  );
  assert.equal(
    shouldApplyDatesSet({
      eventViewType: 'dayGridMonth',
      expectedView: null,
      liveViewType: null,
    }),
    true
  );
});

test('areCalendarDaysEqual compares calendar dates regardless of time-of-day', () => {
  const a = [
    new Date(2026, 11, 12, 0, 0, 0),
    new Date(2026, 11, 13, 0, 0, 0),
  ];
  const b = [
    new Date(2026, 11, 12, 12, 30, 0),
    new Date(2026, 11, 13, 23, 59, 0),
  ];
  const c = [
    new Date(2026, 11, 12, 12, 0, 0),
    new Date(2026, 11, 14, 12, 0, 0),
  ];
  assert.equal(areCalendarDaysEqual(a, b), true);
  assert.equal(areCalendarDaysEqual(a, c), false);
  assert.equal(areCalendarDaysEqual(a, []), false);
});

test('buildWeekDaysForDate aligns to Saturday (6) and Monday (1) starts', () => {
  const wed = new Date(2026, 11, 16, 9, 0, 0);
  const satWeek = buildWeekDaysForDate(wed, 6);
  assert.equal(satWeek.length, 7);
  assert.equal(satWeek[0].getDate(), 12);
  assert.equal(satWeek[6].getDate(), 18);

  const monWeek = buildWeekDaysForDate(wed, 1);
  assert.equal(monWeek[0].getDate(), 14);
  assert.equal(monWeek[6].getDate(), 20);

  assert.equal(
    areCalendarDaysEqual(satWeek, buildWeekDaysFromStart(new Date(2026, 11, 12, 0, 0, 0))),
    true
  );
});

test('isScindeOverlayView detects hidden FullCalendar views in scinde mode', () => {
  assert.equal(isScindeOverlayView('timeGridWeek', true), true);
  assert.equal(isScindeOverlayView('timeGridDay', true), true);
  assert.equal(isScindeOverlayView('dayGridMonth', true), false);
  assert.equal(isScindeOverlayView('timeGridDay', false), false);
});
