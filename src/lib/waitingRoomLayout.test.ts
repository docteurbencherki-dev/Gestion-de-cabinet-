import test from 'node:test';
import assert from 'node:assert/strict';
import {
  chunkWaitingRoomSeats,
  computeWaitingRoomSeatCount,
  deriveChairPaletteFromColor,
  getWaitingRoomLayoutPreset,
  normalizeWaitingRoomSeatCapacity,
  resolveWaitingRoomAppointmentBadge,
} from './waitingRoomLayout';

test('normalizeWaitingRoomSeatCapacity accepts 8, 10, 12, 15 and defaults invalid values to 8', () => {
  assert.equal(normalizeWaitingRoomSeatCapacity(8), 8);
  assert.equal(normalizeWaitingRoomSeatCapacity(10), 10);
  assert.equal(normalizeWaitingRoomSeatCapacity('12'), 12);
  assert.equal(normalizeWaitingRoomSeatCapacity(15), 15);
  assert.equal(normalizeWaitingRoomSeatCapacity(6), 8);
  assert.equal(normalizeWaitingRoomSeatCapacity(undefined), 8);
  assert.equal(normalizeWaitingRoomSeatCapacity('invalid'), 8);
  assert.equal(normalizeWaitingRoomSeatCapacity(Number.NaN), 8);
});

test('getWaitingRoomLayoutPreset returns balanced rows and columns for every capacity', () => {
  assert.deepEqual(
    { columns: getWaitingRoomLayoutPreset(8).columns, rows: getWaitingRoomLayoutPreset(8).rows },
    { columns: 4, rows: 2 }
  );
  assert.deepEqual(
    { columns: getWaitingRoomLayoutPreset(10).columns, rows: getWaitingRoomLayoutPreset(10).rows },
    { columns: 5, rows: 2 }
  );
  assert.deepEqual(
    { columns: getWaitingRoomLayoutPreset(12).columns, rows: getWaitingRoomLayoutPreset(12).rows },
    { columns: 4, rows: 3 }
  );
  assert.deepEqual(
    { columns: getWaitingRoomLayoutPreset(15).columns, rows: getWaitingRoomLayoutPreset(15).rows },
    { columns: 5, rows: 3 }
  );
});

test('computeWaitingRoomSeatCount defaults to 8 chairs for 0..8 patients', () => {
  assert.equal(computeWaitingRoomSeatCount(0), 8);
  assert.equal(computeWaitingRoomSeatCount(1), 8);
  assert.equal(computeWaitingRoomSeatCount(3), 8);
  assert.equal(computeWaitingRoomSeatCount(8), 8);
  assert.equal(computeWaitingRoomSeatCount(-2), 8);
  assert.equal(computeWaitingRoomSeatCount(Number.NaN), 8);
});

test('computeWaitingRoomSeatCount expands in balanced rows of 4 beyond 8 patients', () => {
  assert.equal(computeWaitingRoomSeatCount(9), 12);
  assert.equal(computeWaitingRoomSeatCount(12), 12);
  assert.equal(computeWaitingRoomSeatCount(13), 16);
});

test('computeWaitingRoomSeatCount respects configured capacities 10, 12, and 15', () => {
  assert.equal(computeWaitingRoomSeatCount(4, 10), 10);
  assert.equal(computeWaitingRoomSeatCount(10, 10), 10);
  assert.equal(computeWaitingRoomSeatCount(11, 10), 15);

  assert.equal(computeWaitingRoomSeatCount(7, 12), 12);
  assert.equal(computeWaitingRoomSeatCount(12, 12), 12);
  assert.equal(computeWaitingRoomSeatCount(13, 12), 16);

  assert.equal(computeWaitingRoomSeatCount(8, 15), 15);
  assert.equal(computeWaitingRoomSeatCount(15, 15), 15);
  assert.equal(computeWaitingRoomSeatCount(16, 15), 20);
});

test('chunkWaitingRoomSeats groups chairs according to preset columns', () => {
  const tenSeats = Array.from({ length: 10 }, (_, i) => i + 1);
  assert.deepEqual(
    chunkWaitingRoomSeats(tenSeats, 10).map((r) => r.length),
    [5, 5]
  );

  const twelveSeats = Array.from({ length: 12 }, (_, i) => i + 1);
  assert.deepEqual(
    chunkWaitingRoomSeats(twelveSeats, 12).map((r) => r.length),
    [4, 4, 4]
  );

  const fifteenSeats = Array.from({ length: 15 }, (_, i) => i + 1);
  assert.deepEqual(
    chunkWaitingRoomSeats(fifteenSeats, 15).map((r) => r.length),
    [5, 5, 5]
  );
});

test('deriveChairPaletteFromColor returns null for missing or invalid colors', () => {
  assert.equal(deriveChairPaletteFromColor(null), null);
  assert.equal(deriveChairPaletteFromColor(undefined), null);
  assert.equal(deriveChairPaletteFromColor(''), null);
  assert.equal(deriveChairPaletteFromColor('not-a-color'), null);
});

test('deriveChairPaletteFromColor shades motif colors with readable badge contrast', () => {
  const blue = deriveChairPaletteFromColor('#3b82f6');
  assert.ok(blue);
  assert.equal(blue.backMid, '#3b82f6');
  assert.equal(blue.badgeTextColor, '#ffffff');
  assert.notEqual(blue.backTop, blue.backBottom);

  const red = deriveChairPaletteFromColor('#ef4444');
  assert.ok(red);
  assert.equal(red.backMid, '#ef4444');
  assert.equal(red.badgeTextColor, '#ffffff');

  const green = deriveChairPaletteFromColor('#10b981');
  assert.ok(green);
  assert.equal(green.backMid, '#10b981');

  const yellow = deriveChairPaletteFromColor('#eab308');
  assert.ok(yellow);
  assert.equal(yellow.backMid, '#eab308');
  assert.equal(yellow.badgeTextColor, '#0f172a');

  const black = deriveChairPaletteFromColor('#000000');
  assert.ok(black);
  assert.notEqual(black.backTop, black.backBottom);
  assert.notEqual(black.backMid, '#000000');
  assert.equal(black.badgeTextColor, '#ffffff');

  const shortHex = deriveChairPaletteFromColor('#f00');
  assert.ok(shortHex);
  assert.equal(shortHex.backMid, '#ff0000');
});

test('resolveWaitingRoomAppointmentBadge handles walk-ins, exact times, and flexible periods', () => {
  const todayStr = '2026-12-24';
  const matchesDate = (val: string | undefined | null, target: string) =>
    Boolean(val && val.slice(0, 10) === target);

  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({ todayStr, matchesDate }),
    { hasAppointment: false, label: 'Sans RDV', variant: 'sans_rdv' }
  );

  // Stale appointment from another day without a today appointment counts as Sans RDV
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      appointmentDate: '2026-12-20',
      appointmentTime: '09:00',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: false, label: 'Sans RDV', variant: 'sans_rdv' }
  );

  // Exact appointment time formats cleanly as RDV à HH:MM
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      appointmentDate: '2026-12-24',
      appointmentTime: '8:30',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: true, label: 'RDV à 08:30', variant: 'rdv_time' }
  );
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      appointmentTime: '14.15',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: true, label: 'RDV à 14:15', variant: 'rdv_time' }
  );

  // Flexible appointment periods
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      hasTodayAppointment: true,
      todayAppointmentTime: 'Matin',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: true, label: 'RDV matin', variant: 'rdv_period' }
  );
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      hasTodayAppointment: true,
      todayAppointmentTime: 'Après-midi',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: true, label: 'RDV après-midi', variant: 'rdv_period' }
  );
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      hasTodayAppointment: true,
      todayAppointmentTime: 'Soir',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: true, label: 'RDV soir', variant: 'rdv_period' }
  );
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      hasTodayAppointment: true,
      todayAppointmentTime: 'Journée',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: true, label: 'RDV journée', variant: 'rdv_period' }
  );
  assert.deepEqual(
    resolveWaitingRoomAppointmentBadge({
      hasTodayAppointment: true,
      todayAppointmentTime: 'Non précisé',
      todayStr,
      matchesDate,
    }),
    { hasAppointment: true, label: 'RDV', variant: 'rdv_period' }
  );
});
