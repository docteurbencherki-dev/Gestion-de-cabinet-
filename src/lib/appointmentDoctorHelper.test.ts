import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  REQUIRED_DOCTOR_ERROR,
  canShowAppointmentDoctorBadge,
  resolveModalDoctorState,
  resolveValidatedAppointmentDoctor,
  selectRequiredDoctor,
} from './appointmentDoctorHelper';

const doctors = [
  { id: 'doc-1', name: 'admin' },
  { id: 'doc-2', name: 'Dr. Amrani' },
  { id: 'doc-3', name: 'Dr. Mansouri' },
];

describe('resolveModalDoctorState', () => {
  it('locks to effectiveLockedDoctor in both create and edit modes', () => {
    assert.deepEqual(
      resolveModalDoctorState({
        effectiveLockedDoctor: 'dr. amrani',
        activeAgendaDoctor: null,
        doctorOptions: doctors,
        editingAppId: null,
      }),
      { isLocked: true, fixedDoctorName: 'Dr. Amrani' }
    );

    assert.deepEqual(
      resolveModalDoctorState({
        effectiveLockedDoctor: 'Dr. Amrani',
        activeAgendaDoctor: 'admin',
        doctorOptions: doctors,
        editingAppId: 'app-1',
      }),
      { isLocked: true, fixedDoctorName: 'Dr. Amrani' }
    );
  });

  it('locks to activeAgendaDoctor when creating a new appointment after choosing a doctor beforehand', () => {
    assert.deepEqual(
      resolveModalDoctorState({
        effectiveLockedDoctor: null,
        activeAgendaDoctor: 'admin',
        doctorOptions: doctors,
        editingAppId: null,
      }),
      { isLocked: true, fixedDoctorName: 'admin' }
    );

    assert.deepEqual(
      resolveModalDoctorState({
        effectiveLockedDoctor: null,
        activeAgendaDoctor: 'dr. mansouri',
        doctorOptions: doctors,
        editingAppId: null,
      }),
      { isLocked: true, fixedDoctorName: 'Dr. Mansouri' }
    );
  });

  it('allows choosing a doctor when agenda filter is Tous (null) and multiple doctors exist', () => {
    assert.deepEqual(
      resolveModalDoctorState({
        effectiveLockedDoctor: null,
        activeAgendaDoctor: null,
        doctorOptions: doctors,
        editingAppId: null,
      }),
      { isLocked: false, fixedDoctorName: null }
    );
  });

  it('locks to the sole doctor when only one doctor option exists', () => {
    assert.deepEqual(
      resolveModalDoctorState({
        effectiveLockedDoctor: null,
        activeAgendaDoctor: null,
        doctorOptions: [{ id: 'doc-1', name: 'admin' }],
        editingAppId: null,
      }),
      { isLocked: true, fixedDoctorName: 'admin' }
    );
  });

  it('keeps doctor selection editable when editing an existing appointment without an account lock', () => {
    assert.deepEqual(
      resolveModalDoctorState({
        effectiveLockedDoctor: null,
        activeAgendaDoctor: 'admin',
        doctorOptions: doctors,
        editingAppId: 'app-42',
      }),
      { isLocked: false, fixedDoctorName: null }
    );
  });
});

describe('selectRequiredDoctor', () => {
  it('keeps the currently selected doctor active instead of clearing it when clicked again', () => {
    assert.equal(selectRequiredDoctor('hadj djilani', 'hadj djilani'), 'hadj djilani');
    assert.equal(selectRequiredDoctor('Dr. Amrani', 'dr. amrani'), 'dr. amrani');
  });

  it('switches to another doctor when clicked', () => {
    assert.equal(selectRequiredDoctor('hadj djilani', 'Dr. Mansouri'), 'Dr. Mansouri');
    assert.equal(selectRequiredDoctor(undefined, 'Dr. Amrani'), 'Dr. Amrani');
  });
});

describe('resolveValidatedAppointmentDoctor', () => {
  it('rejects saving without a doctor when doctor options exist', () => {
    assert.deepEqual(
      resolveValidatedAppointmentDoctor({
        fixedDoctorName: null,
        selectedDoctor: undefined,
        doctorOptions: doctors,
      }),
      { doctor: null, error: REQUIRED_DOCTOR_ERROR }
    );
    assert.deepEqual(
      resolveValidatedAppointmentDoctor({
        fixedDoctorName: null,
        selectedDoctor: '   ',
        doctorOptions: doctors,
      }),
      { doctor: null, error: REQUIRED_DOCTOR_ERROR }
    );
  });

  it('returns the resolved fixed or selected doctor when provided', () => {
    assert.deepEqual(
      resolveValidatedAppointmentDoctor({
        fixedDoctorName: 'Dr. Amrani',
        selectedDoctor: undefined,
        doctorOptions: doctors,
      }),
      { doctor: 'Dr. Amrani', error: null }
    );
    assert.deepEqual(
      resolveValidatedAppointmentDoctor({
        fixedDoctorName: null,
        selectedDoctor: '  Dr. Mansouri ',
        doctorOptions: doctors,
      }),
      { doctor: 'Dr. Mansouri', error: null }
    );
  });

  it('allows null doctor only when no doctors are configured', () => {
    assert.deepEqual(
      resolveValidatedAppointmentDoctor({
        fixedDoctorName: null,
        selectedDoctor: undefined,
        doctorOptions: [],
      }),
      { doctor: null, error: null }
    );
  });
});

describe('canShowAppointmentDoctorBadge', () => {
  const directory = [
    { name: 'hadj djilani', isPrimary: true },
    { name: 'Dr. Amrani', isPrimary: false },
  ];

  it('shows the badge for the primary/admin doctor and hides it for secondary doctors', () => {
    assert.equal(
      canShowAppointmentDoctorBadge({
        currentDoctor: { name: 'hadj djilani', isPrimary: true },
        loginRole: 'doctor',
      }),
      true
    );
    assert.equal(
      canShowAppointmentDoctorBadge({
        currentDoctor: { name: 'Dr. Amrani', isPrimary: false },
        loginRole: 'doctor',
      }),
      false
    );
    assert.equal(
      canShowAppointmentDoctorBadge({
        effectiveLockedDoctor: 'Dr. Amrani',
        currentDoctor: { name: 'hadj djilani', isPrimary: true },
        loginRole: 'doctor',
      }),
      false
    );
  });

  it('hides the badge for nurse sessions and resolves currentUser fallback against the directory', () => {
    assert.equal(
      canShowAppointmentDoctorBadge({ loginRole: 'nurse', currentUser: 'Inf. Fatima' }),
      false
    );
    assert.equal(
      canShowAppointmentDoctorBadge({
        loginRole: 'doctor',
        currentUser: 'hadj djilani',
        registeredDoctors: directory,
      }),
      true
    );
    assert.equal(
      canShowAppointmentDoctorBadge({
        loginRole: 'doctor',
        currentUser: 'Dr. Amrani',
        registeredDoctors: directory,
      }),
      false
    );
  });

  it('honors an explicit showDoctorBadge override', () => {
    assert.equal(
      canShowAppointmentDoctorBadge({ showDoctorBadge: true, effectiveLockedDoctor: 'Dr. Amrani' }),
      true
    );
    assert.equal(
      canShowAppointmentDoctorBadge({
        showDoctorBadge: false,
        currentDoctor: { name: 'hadj djilani', isPrimary: true },
      }),
      false
    );
  });
});

