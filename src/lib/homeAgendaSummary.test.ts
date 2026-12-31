import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatHomeAgendaSummaryFr,
  getHomeAgendaSummary,
} from './homeAgendaSummary';

test('getHomeAgendaSummary returns zeros for empty or missing list', () => {
  const now = new Date(2026, 11, 31, 9, 0);
  assert.deepEqual(getHomeAgendaSummary([], now), { todayCount: 0, nextTime: null });
  assert.deepEqual(getHomeAgendaSummary(undefined, now), { todayCount: 0, nextTime: null });
  assert.deepEqual(getHomeAgendaSummary(null, now), { todayCount: 0, nextTime: null });
});

test('getHomeAgendaSummary counts only today non-cancelled appointments and picks next upcoming', () => {
  const now = new Date(2026, 11, 31, 9, 15);
  const appointments = [
    { date: '2026-12-31', time: '08:30', status: 'scheduled' },
    { date: '2026-12-31T10:00:00.000Z', time: '10:30', status: 'confirmed' },
    { date: '2026-12-31', time: '09:45', status: 'scheduled' },
    { date: '2026-12-31', time: '09:20', status: 'cancelled' },
    { date: '2026-12-31', time: '09:30', status: 'completed' },
    { date: '2027-01-01', time: '09:00', status: 'scheduled' },
    { date: '2026-12-30', time: '14:00', status: 'scheduled' },
  ];

  assert.deepEqual(getHomeAgendaSummary(appointments, now), {
    todayCount: 4,
    nextTime: '09:45',
  });
});

test('formatHomeAgendaSummaryFr formats clean French unboxed summary strings', () => {
  assert.equal(
    formatHomeAgendaSummaryFr({ todayCount: 0, nextTime: null }),
    "Aucun rendez-vous aujourd'hui"
  );
  assert.equal(
    formatHomeAgendaSummaryFr({ todayCount: 3, nextTime: null }),
    "3 rendez-vous aujourd'hui"
  );
  assert.equal(
    formatHomeAgendaSummaryFr({ todayCount: 2, nextTime: '11:00' }),
    "2 rendez-vous aujourd'hui · Prochain à 11:00"
  );
});
