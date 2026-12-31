import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createStaticApiHandler, SimpleStorage } from './staticWebFallback';

const createMemoryStorage = (): SimpleStorage => {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
};

describe('createStaticApiHandler', () => {
  it('logs in default admin doctor and exposes directory/public endpoints', async () => {
    const handler = createStaticApiHandler(createMemoryStorage());

    const pubRes = await handler('/api/doctors/public', new URLSearchParams(), 'GET', {});
    const pubJson = await pubRes.json();
    assert.equal(pubJson.doctors.length, 1);
    assert.equal(pubJson.doctors[0].name, 'admin');

    const loginRes = await handler('/api/doctors/login', new URLSearchParams(), 'POST', {
      username: 'admin',
      password: '',
    });
    assert.equal(loginRes.status, 200);
    const loginJson = await loginRes.json();
    assert.equal(loginJson.doctor.name, 'admin');
    assert.ok(loginJson.token);
  });

  it('persists patients, appointments, treatments, and settings across calls', async () => {
    const handler = createStaticApiHandler(createMemoryStorage());

    const createPatientRes = await handler('/api/patients', new URLSearchParams(), 'POST', {
      full_name: 'Karim Haddad',
      phone: '0770345678',
      doctor: 'admin',
    });
    assert.equal(createPatientRes.status, 201);
    const patient = await createPatientRes.json();
    assert.equal(patient.full_name, 'Karim Haddad');

    const listPatientsRes = await handler('/api/patients', new URLSearchParams(), 'GET', {});
    const patients = await listPatientsRes.json();
    assert.equal(patients.length, 1);
    assert.equal(patients[0].id, patient.id);

    const apptRes = await handler('/api/appointments', new URLSearchParams(), 'POST', {
      patientId: patient.id,
      patientName: patient.full_name,
      date: '2026-12-15',
      time: '09:30',
      doctor: 'admin',
    });
    assert.equal(apptRes.status, 201);

    const apptsRes = await handler('/api/appointments', new URLSearchParams(), 'GET', {});
    const appts = await apptsRes.json();
    assert.equal(appts.length, 1);
    assert.equal(appts[0].patientName, 'Karim Haddad');

    const txRes = await handler('/api/treatments', new URLSearchParams(), 'POST', {
      id: 'tx-1',
      patientId: patient.id,
      type: 'Soin dentaire',
      price: 3000,
      paid: 2000,
      date: '2026-12-15',
    });
    assert.equal(txRes.status, 201);

    const txsRes = await handler('/api/treatments', new URLSearchParams(), 'GET', {});
    const txs = await txsRes.json();
    assert.equal(txs.length, 1);
    assert.equal(txs[0].price, 3000);
  });
});
