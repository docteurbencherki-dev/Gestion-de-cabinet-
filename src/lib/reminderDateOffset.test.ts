import test from 'node:test';
import assert from 'node:assert/strict';
import {
  diffDaysFromToday,
  getReminderOffsetPreviewFr,
  parseReminderDaysInput,
} from './reminderDateOffset';

test('parseReminderDaysInput accepts valid non-negative integers and rejects invalid input', () => {
  assert.equal(parseReminderDaysInput('0'), 0);
  assert.equal(parseReminderDaysInput('10'), 10);
  assert.equal(parseReminderDaysInput('  30 '), 30);
  assert.equal(parseReminderDaysInput(''), null);
  assert.equal(parseReminderDaysInput('-5'), null);
  assert.equal(parseReminderDaysInput('2.5'), null);
  assert.equal(parseReminderDaysInput('abc'), null);
  assert.equal(parseReminderDaysInput('9999'), null);
});

test('getReminderOffsetPreviewFr rolls across year boundary and returns exact French weekday', () => {
  // 2026-12-31 is Thursday (Jeudi)
  const base = new Date(2026, 11, 31, 19, 27);

  assert.deepEqual(getReminderOffsetPreviewFr(9, base), {
    dateKey: '2027-01-09',
    weekday: 'Samedi',
    shortDate: '09/01/2027',
    fullLabel: 'Samedi 09/01/2027',
    days: 9,
  });

  assert.deepEqual(getReminderOffsetPreviewFr(10, base), {
    dateKey: '2027-01-10',
    weekday: 'Dimanche',
    shortDate: '10/01/2027',
    fullLabel: 'Dimanche 10/01/2027',
    days: 10,
  });

  assert.deepEqual(getReminderOffsetPreviewFr(0, base), {
    dateKey: '2026-12-31',
    weekday: 'Jeudi',
    shortDate: '31/12/2026',
    fullLabel: 'Jeudi 31/12/2026',
    days: 0,
  });
});

test('diffDaysFromToday computes exact calendar days across months and years', () => {
  const base = new Date(2026, 11, 31, 23, 55);
  assert.equal(diffDaysFromToday('2026-12-31', base), 0);
  assert.equal(diffDaysFromToday('2027-01-01', base), 1);
  assert.equal(diffDaysFromToday('2027-01-10', base), 10);
  assert.equal(diffDaysFromToday('2026-12-25', base), -6);
  assert.equal(diffDaysFromToday('invalid', base), null);
});
