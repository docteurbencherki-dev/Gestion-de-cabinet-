import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  hasAppointmentBookedAfterAbandonment,
  isPatientAbandonedOnDate,
  isPatientEffectivelyAbandonedOnDate,
} from '../logic';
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

describe('abandoned waiting-room patient re-booked as RDV', () => {
  const today = '2026-12-26';

  it('clears effective abandonment when an RDV is created after abandoned_at (including SQLite UTC format)', () => {
    const patient = {
      id: 42,
      full_name: 'بسكري زهرة',
      status: 'abandoned',
      abandoned_at: '2026-12-26T09:00:00.000Z',
      abandoned_dates: JSON.stringify([today]),
      registration_date: today,
    };

    const appointments = [
      {
        id: 'app-1',
        patientId: '42',
        patientName: 'بسكري زهرة',
        date: today,
        time: '15:00',
        status: 'scheduled',
        // SQLite CURRENT_TIMESTAMP UTC format without Z suffix
        created_at: '2026-12-26 09:05:00',
      },
    ];

    assert.equal(isPatientAbandonedOnDate(patient, today, today), true);
    assert.equal(hasAppointmentBookedAfterAbandonment(patient, appointments, today, today), true);
    assert.equal(isPatientEffectivelyAbandonedOnDate(patient, today, appointments, today), false);
  });

  it('keeps patient abandoned when the appointment was booked before abandonment', () => {
    const patient = {
      id: 42,
      status: 'abandoned',
      abandoned_at: '2026-12-26T10:00:00.000Z',
      abandonedDates: [today],
    };

    const appointments = [
      {
        id: 'app-older',
        patientId: '42',
        date: today,
        time: '09:30',
        status: 'scheduled',
        created_at: '2026-12-26 08:30:00',
      },
    ];

    assert.equal(hasAppointmentBookedAfterAbandonment(patient, appointments, today, today), false);
    assert.equal(isPatientEffectivelyAbandonedOnDate(patient, today, appointments, today), true);
  });

  it('ignores cancelled appointments and accepts future non-cancelled appointments booked after abandonment', () => {
    const patient = {
      id: 42,
      status: 'abandoned',
      abandoned_at: '2026-12-26T09:00:00.000Z',
      abandonedDates: [today],
    };

    const cancelledOnly = [
      {
        id: 'app-c',
        patientId: '42',
        date: today,
        time: '14:00',
        status: 'cancelled',
        created_at: '2026-12-26T09:10:00.000Z',
      },
    ];
    assert.equal(isPatientEffectivelyAbandonedOnDate(patient, today, cancelledOnly, today), true);

    const futureAppt = [
      {
        id: 'app-f',
        patientId: '42',
        date: '2026-12-28',
        time: '11:00',
        status: 'scheduled',
        created_at: '2026-12-26T09:10:00.000Z',
      },
    ];
    assert.equal(isPatientEffectivelyAbandonedOnDate(patient, today, futureAppt, today), false);
  });

  it('staticWebFallback clears today abandonment and sets appointment_today/appointment_future on POST /api/appointments', async () => {
    const handler = createStaticApiHandler(createMemoryStorage());
    const todayIso = new Date().toISOString().substring(0, 10);

    const createRes = await handler('/api/patients', new URLSearchParams(), 'POST', {
      full_name: 'Zahra Baskri',
      phone: '0550000000',
    });
    const patient = await createRes.json();

    await handler(`/api/patients/${patient.id}/status`, new URLSearchParams(), 'PATCH', {
      status: 'abandoned',
      abandoned_date: todayIso,
      abandoned_at: new Date().toISOString(),
    });

    await handler('/api/appointments', new URLSearchParams(), 'POST', {
      patientId: patient.id,
      patientName: patient.full_name,
      date: todayIso,
      time: '16:00',
      status: 'scheduled',
    });

    const listRes = await handler('/api/patients', new URLSearchParams(), 'GET', {});
    const patients = await listRes.json();
    const updated = patients.find((p: any) => String(p.id) === String(patient.id));

    assert.equal(updated.status, 'appointment_today');
    assert.deepEqual(updated.abandonedDates || [], []);
    assert.equal(updated.abandoned_at ?? null, null);
    assert.equal(updated.appointment_date, todayIso);
    assert.equal(updated.appointment_time, '16:00');
  });
});
