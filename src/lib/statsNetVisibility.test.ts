import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeYearlyVisibleNetTotal,
  shouldShowMonthlyNetAmount,
} from './statsNetVisibility';

test('hides Montant net for months with no patients, revenue, or consumables even if recurring charges exist', () => {
  assert.equal(
    shouldShowMonthlyNetAmount({
      patientCount: 0,
      newPatientsCount: 0,
      revenue: 0,
      consumablesTotal: 0,
      chargesTotal: 74057,
    }),
    false
  );
});

test('shows Montant net when patients, revenue, or consumables are recorded', () => {
  assert.equal(
    shouldShowMonthlyNetAmount({
      patientCount: 3,
      newPatientsCount: 3,
      revenue: 0,
      consumablesTotal: 25500,
      chargesTotal: 74057,
    }),
    true
  );

  assert.equal(
    shouldShowMonthlyNetAmount({
      patientCount: 0,
      revenue: 15000,
      consumablesTotal: 0,
      chargesTotal: 74057,
    }),
    true
  );

  assert.equal(
    shouldShowMonthlyNetAmount({
      patientCount: 0,
      revenue: 0,
      consumablesTotal: 5000,
      chargesTotal: 74057,
    }),
    true
  );
});

test('yearly net total only sums months with recorded activity', () => {
  const result = computeYearlyVisibleNetTotal([
    {
      patientCount: 3,
      newPatientsCount: 3,
      revenue: 0,
      consumablesTotal: 25500,
      chargesTotal: 74057,
    },
    {
      patientCount: 0,
      newPatientsCount: 0,
      revenue: 0,
      consumablesTotal: 0,
      chargesTotal: 74057,
    },
    {
      patientCount: 0,
      newPatientsCount: 0,
      revenue: 0,
      consumablesTotal: 0,
      chargesTotal: 74067,
    },
  ]);

  assert.equal(result.hasAnyActiveMonth, true);
  assert.equal(result.total, -99557);
});

test('yearly net total reports no active month when all months are empty', () => {
  const result = computeYearlyVisibleNetTotal([
    {
      patientCount: 0,
      revenue: 0,
      consumablesTotal: 0,
      chargesTotal: 74057,
    },
  ]);

  assert.equal(result.hasAnyActiveMonth, false);
  assert.equal(result.total, 0);
});
