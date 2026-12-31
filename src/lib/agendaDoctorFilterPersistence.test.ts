import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENDA_DOCTOR_ALL_SENTINEL,
  getAgendaDoctorStorageKey,
  readPersistedAgendaDoctorFilter,
  resolveAgendaDoctorSelection,
  StorageLike,
  writePersistedAgendaDoctorFilter,
} from './agendaDoctorFilterPersistence';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key)! : null),
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

test('persists and restores "Tous" (null) selection for principal doctor', () => {
  const storage = createMemoryStorage();
  const key = 'doctor_principal';

  writePersistedAgendaDoctorFilter(storage, key, null);
  assert.equal(storage.getItem(getAgendaDoctorStorageKey(key)!), AGENDA_DOCTOR_ALL_SENTINEL);

  const persisted = readPersistedAgendaDoctorFilter(storage, key);
  assert.deepEqual(persisted, { hasSaved: true, value: null });

  const resolved = resolveAgendaDoctorSelection({
    effectiveLockedDoctor: null,
    explicitDoctorName: null,
    persisted,
    defaultDoctor: 'admin',
    doctorOptions: [{ name: 'admin' }, { name: 'Dr. Amrani' }],
  });
  assert.equal(resolved, null);
});

test('persists and restores a specific doctor selection when still available', () => {
  const storage = createMemoryStorage();
  const key = 'doctor_principal';

  writePersistedAgendaDoctorFilter(storage, key, 'Dr. Amrani');
  const persisted = readPersistedAgendaDoctorFilter(storage, key);
  assert.deepEqual(persisted, { hasSaved: true, value: 'Dr. Amrani' });

  const resolved = resolveAgendaDoctorSelection({
    effectiveLockedDoctor: null,
    explicitDoctorName: null,
    persisted,
    defaultDoctor: 'admin',
    doctorOptions: [{ name: 'admin' }, { name: 'Dr. Amrani' }],
  });
  assert.equal(resolved, 'Dr. Amrani');
});

test('falls back to defaultDoctor when no preference was saved yet', () => {
  const storage = createMemoryStorage();
  const persisted = readPersistedAgendaDoctorFilter(storage, 'doctor_principal');
  assert.deepEqual(persisted, { hasSaved: false, value: null });

  const resolved = resolveAgendaDoctorSelection({
    effectiveLockedDoctor: null,
    explicitDoctorName: null,
    persisted,
    defaultDoctor: 'admin',
    doctorOptions: [{ name: 'admin' }, { name: 'Dr. Amrani' }],
  });
  assert.equal(resolved, 'admin');
});

test('falls back to defaultDoctor if saved doctor is no longer visible or present', () => {
  const storage = createMemoryStorage();
  writePersistedAgendaDoctorFilter(storage, 'doctor_principal', 'Dr. Mansouri');
  const persisted = readPersistedAgendaDoctorFilter(storage, 'doctor_principal');

  const resolved = resolveAgendaDoctorSelection({
    effectiveLockedDoctor: null,
    explicitDoctorName: null,
    persisted,
    defaultDoctor: 'admin',
    doctorOptions: [{ name: 'admin' }, { name: 'Dr. Amrani' }],
  });
  assert.equal(resolved, 'admin');
});

test('keeps locked doctor when effectiveLockedDoctor is set, ignoring persisted "Tous"', () => {
  const storage = createMemoryStorage();
  writePersistedAgendaDoctorFilter(storage, 'doctor_principal', null);
  const persisted = readPersistedAgendaDoctorFilter(storage, 'doctor_principal');

  const resolved = resolveAgendaDoctorSelection({
    effectiveLockedDoctor: 'Dr. Amrani',
    explicitDoctorName: null,
    persisted,
    defaultDoctor: 'Dr. Amrani',
    doctorOptions: [{ name: 'admin' }, { name: 'Dr. Amrani' }],
  });
  assert.equal(resolved, 'Dr. Amrani');
});

test('honors explicitDoctorName when booking for a specific doctor without erasing persisted preference', () => {
  const storage = createMemoryStorage();
  writePersistedAgendaDoctorFilter(storage, 'doctor_principal', null);
  const persisted = readPersistedAgendaDoctorFilter(storage, 'doctor_principal');

  const resolved = resolveAgendaDoctorSelection({
    effectiveLockedDoctor: null,
    explicitDoctorName: 'Dr. Amrani',
    persisted,
    defaultDoctor: 'admin',
    doctorOptions: [{ name: 'admin' }, { name: 'Dr. Amrani' }],
  });
  assert.equal(resolved, 'Dr. Amrani');
  assert.deepEqual(readPersistedAgendaDoctorFilter(storage, 'doctor_principal'), {
    hasSaved: true,
    value: null,
  });
});
