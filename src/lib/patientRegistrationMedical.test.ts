import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMedicalEntry,
  removeMedicalEntry,
  toggleDiseaseEntry,
  isDiseaseSelected,
  filterVisibleDiseases,
  mergePendingMedicalInput,
  parseCommaSeparatedMedicalList,
} from './patientRegistrationMedical';

test('parseCommaSeparatedMedicalList handles strings, arrays, semicolons and blanks', () => {
  assert.deepEqual(
    parseCommaSeparatedMedicalList('Diabète, Hypertension ; Asthme, '),
    ['Diabète', 'Hypertension', 'Asthme']
  );
  assert.deepEqual(
    parseCommaSeparatedMedicalList(['Diabète', '  ', 'Anémie']),
    ['Diabète', 'Anémie']
  );
  assert.deepEqual(parseCommaSeparatedMedicalList(''), []);
  assert.deepEqual(parseCommaSeparatedMedicalList(null), []);
});

test('addMedicalEntry deduplicates case- and accent-insensitively and supports multiple values', () => {
  assert.equal(addMedicalEntry('', 'Diabète'), 'Diabète');
  assert.equal(addMedicalEntry('Diabète', 'diabete'), 'Diabète');
  assert.equal(addMedicalEntry('Diabète', 'Hypertension, Asthme'), 'Diabète, Hypertension, Asthme');
  assert.equal(addMedicalEntry('Diabète, Asthme', '  '), 'Diabète, Asthme');
});

test('removeMedicalEntry removes matching entry case- and accent-insensitively', () => {
  assert.equal(
    removeMedicalEntry('Diabète, Hypertension, Asthme', 'hypertension'),
    'Diabète, Asthme'
  );
  assert.equal(removeMedicalEntry('Diabète', 'diabete'), '');
});

test('toggleDiseaseEntry and isDiseaseSelected match across fr/ar/en variants and store French label', () => {
  const diabetes = { id: 'diabetes', fr: 'Diabète', ar: 'السكري', en: 'Diabetes' };
  const added = toggleDiseaseEntry('', diabetes);
  assert.equal(added, 'Diabète');
  assert.equal(isDiseaseSelected(added, diabetes), true);
  assert.equal(isDiseaseSelected('السكري', diabetes), true);
  assert.equal(toggleDiseaseEntry('السكري, Asthme', diabetes), 'Asthme');
});

test('filterVisibleDiseases hides hidden items and filters by query', () => {
  const list = [
    { id: '1', fr: 'Diabète', hidden: false },
    { id: '2', fr: 'Hypertension', hidden: true },
    { id: '3', fr: 'Anémie', hidden: false },
  ];
  assert.deepEqual(
    filterVisibleDiseases(list, '').map((d) => d.fr),
    ['Diabète', 'Anémie']
  );
  assert.deepEqual(
    filterVisibleDiseases(list, 'diab').map((d) => d.fr),
    ['Diabète']
  );
});

test('mergePendingMedicalInput merges typed text before submit without duplication', () => {
  assert.equal(mergePendingMedicalInput('Metformine 500mg', 'Kardégic 75mg'), 'Metformine 500mg, Kardégic 75mg');
  assert.equal(mergePendingMedicalInput('Metformine', 'metformine'), 'Metformine');
  assert.equal(mergePendingMedicalInput('Metformine', '   '), 'Metformine');
});
