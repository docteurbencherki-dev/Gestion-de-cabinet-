import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatWorkingHoursRange,
  getDefaultFallbackTime,
  getWorkingHoursList,
  getWorkingMinutesForHour,
  isTimeWithinWorkingHours,
  normalizeWorkingHoursChange,
  parseSavedWorkingHours,
  parseTimeValue,
  selectWorkingHour,
  selectWorkingMinute,
} from './workingHoursTime';

test('parseSavedWorkingHours preserves end hours earlier than 20 (e.g. 16:00)', () => {
  assert.deepEqual(parseSavedWorkingHours('8', '16'), { startHour: 8, endHour: 16 });
  assert.deepEqual(parseSavedWorkingHours('9', '13'), { startHour: 9, endHour: 13 });
  assert.deepEqual(parseSavedWorkingHours('7', '19'), { startHour: 7, endHour: 19 });
});

test('parseSavedWorkingHours falls back on missing, blank, or invalid values and guards inverted ranges', () => {
  assert.deepEqual(parseSavedWorkingHours(null, null), { startHour: 8, endHour: 22 });
  assert.deepEqual(parseSavedWorkingHours('', 'abc'), { startHour: 8, endHour: 22 });
  assert.deepEqual(parseSavedWorkingHours('16', '16'), { startHour: 16, endHour: 17 });
  assert.deepEqual(parseSavedWorkingHours('18', '14'), { startHour: 18, endHour: 19 });
  assert.deepEqual(parseSavedWorkingHours('23', '24'), { startHour: 23, endHour: 24 });
  assert.deepEqual(parseSavedWorkingHours('-1', '30'), { startHour: 8, endHour: 22 });
});

test('normalizeWorkingHoursChange adjusts the opposite bound when inverted', () => {
  assert.deepEqual(normalizeWorkingHoursChange(16, 16, 'start'), { startHour: 16, endHour: 17 });
  assert.deepEqual(normalizeWorkingHoursChange(15, 14, 'end'), { startHour: 13, endHour: 14 });
  assert.deepEqual(normalizeWorkingHoursChange(8, 16, 'end'), { startHour: 8, endHour: 16 });
});

test('getWorkingHoursList returns only configured working hours', () => {
  assert.deepEqual(getWorkingHoursList(8, 16), [8, 9, 10, 11, 12, 13, 14, 15, 16]);
  assert.deepEqual(getWorkingHoursList(10, 18), [10, 11, 12, 13, 14, 15, 16, 17, 18]);
  assert.deepEqual(getWorkingHoursList(21, 24), [21, 22, 23]);
});

test('getWorkingMinutesForHour restricts closing hour to 00 and excludes out-of-range hours', () => {
  const openMinutes = getWorkingMinutesForHour(8, 8, 16);
  assert.equal(openMinutes.length, 60);
  assert.equal(openMinutes[0], 0);
  assert.equal(openMinutes[59], 59);

  assert.deepEqual(getWorkingMinutesForHour(15, 8, 16).length, 60);
  assert.deepEqual(getWorkingMinutesForHour(16, 8, 16), [0]);
  assert.deepEqual(getWorkingMinutesForHour(7, 8, 16), []);
  assert.deepEqual(getWorkingMinutesForHour(17, 8, 16), []);
  assert.equal(getWorkingMinutesForHour(23, 8, 24).length, 60);
});

test('parseTimeValue and isTimeWithinWorkingHours validate boundaries', () => {
  assert.deepEqual(parseTimeValue('08:30'), { hour: 8, minute: 30 });
  assert.deepEqual(parseTimeValue('9:05'), { hour: 9, minute: 5 });
  assert.equal(parseTimeValue('Matin'), null);
  assert.equal(parseTimeValue('24:00'), null);
  assert.equal(parseTimeValue(''), null);

  assert.equal(isTimeWithinWorkingHours('08:00', 8, 16), true);
  assert.equal(isTimeWithinWorkingHours('15:59', 8, 16), true);
  assert.equal(isTimeWithinWorkingHours('16:00', 8, 16), true);
  assert.equal(isTimeWithinWorkingHours('16:01', 8, 16), false);
  assert.equal(isTimeWithinWorkingHours('07:59', 8, 16), false);
  assert.equal(isTimeWithinWorkingHours('Journée', 8, 16), false);
});

test('selectWorkingHour preserves valid minutes and clamps closing hour to 00', () => {
  assert.equal(selectWorkingHour('', 10, 8, 16), '10:00');
  assert.equal(selectWorkingHour('Journée', 9, 8, 16), '09:00');
  assert.equal(selectWorkingHour('09:42', 11, 8, 16), '11:42');
  assert.equal(selectWorkingHour('10:30', 16, 8, 16), '16:00');
  assert.equal(selectWorkingHour('10:30', 19, 8, 16), '10:30');
});

test('selectWorkingMinute defaults to startHour when empty and respects closing hour', () => {
  assert.equal(selectWorkingMinute('', 30, 8, 16), '08:30');
  assert.equal(selectWorkingMinute('Matin', 15, 10, 18), '10:15');
  assert.equal(selectWorkingMinute('10:00', 45, 8, 16), '10:45');
  assert.equal(selectWorkingMinute('16:00', 30, 8, 16), '16:00');
  assert.equal(selectWorkingMinute('21:30', 15, 8, 16), '08:15');
});

test('getDefaultFallbackTime and formatWorkingHoursRange reflect active bounds', () => {
  assert.equal(getDefaultFallbackTime(8, 16), '09:00');
  assert.equal(getDefaultFallbackTime(10, 18), '10:00');
  assert.equal(getDefaultFallbackTime(5, 8), '05:00');
  assert.equal(formatWorkingHoursRange(8, 16), '08:00 – 16:00');
  assert.equal(formatWorkingHoursRange(8, 24), '08:00 – 24:00');
});
