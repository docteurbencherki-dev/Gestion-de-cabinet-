import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import {
  countTreatmentsForDoctor,
  getDoctorManagementPermissions,
  isLegacyDefaultPrincipalName,
  normalizeDoctorIdentityKey,
  reconcileClientDoctorCollections,
  resolveEffectiveDoctorReference,
  resolveOrphanedPrincipalDoctorTarget,
} from "./legacyPrincipalDoctorMigration";
import {
  cascadeDoctorRenameInSqlite,
  countDoctorTreatmentsInSqlite,
  ensureDefaultPrincipalDoctorAdminInSqlite,
  getDoctorTreatmentCountsInSqlite,
  reassignDeletedDoctorReferencesInSqlite,
  reconcileSqliteDoctorRecords,
  syncPrimaryDoctorNameFromClinicSettingsInSqlite,
} from "./doctorSqliteMigration";
import {
  getClinicPerformingDoctorOptions,
  getNormalizedDoctorIdentity,
  getOtherDoctorDisplayName,
  shouldPromptPerformingDoctor,
} from "../logic";

const createTestDb = () => {
  const db = new Database(":memory:");
  db.exec(`
    CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
    CREATE TABLE doctors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL DEFAULT '',
      password_salt TEXT NOT NULL DEFAULT '',
      visible INTEGER NOT NULL DEFAULT 1,
      is_primary INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      doctor TEXT
    );
    CREATE TABLE treatments (
      id TEXT PRIMARY KEY,
      patient_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      doctor TEXT,
      doctor_id TEXT
    );
    CREATE TABLE appointments (
      id TEXT PRIMARY KEY,
      patient_id INTEGER NOT NULL,
      patient_name TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      doctor TEXT
    );
    CREATE TABLE prescriptions (
      id TEXT PRIMARY KEY,
      patient_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      medications TEXT NOT NULL,
      doctor TEXT
    );
  `);
  return db;
};

test("normalizeDoctorIdentityKey handles Dr. prefix with or without space and case differences", () => {
  assert.equal(normalizeDoctorIdentityKey("Dr. Bencherki"), "bencherki");
  assert.equal(normalizeDoctorIdentityKey("dr.bencherki"), "bencherki");
  assert.equal(normalizeDoctorIdentityKey("Dr Bencherki"), "bencherki");
  assert.equal(normalizeDoctorIdentityKey("bencherki"), "bencherki");
  assert.equal(normalizeDoctorIdentityKey("Docteur Bencherki"), "bencherki");
  assert.equal(normalizeDoctorIdentityKey("hadj djilani"), "hadj djilani");
  assert.equal(normalizeDoctorIdentityKey("Dr. hadj djilani"), "hadj djilani");
  assert.equal(getNormalizedDoctorIdentity("dr.bencherki"), "bencherki");
  assert.equal(isLegacyDefaultPrincipalName("dr.bencherki"), true);
  assert.equal(isLegacyDefaultPrincipalName("admin"), true);
  assert.equal(isLegacyDefaultPrincipalName("Admin"), true);
  assert.equal(isLegacyDefaultPrincipalName("hadj djilani"), false);
});

test("resolveOrphanedPrincipalDoctorTarget returns sole/primary non-Bencherki doctor only when no Bencherki account exists", () => {
  assert.deepEqual(
    resolveOrphanedPrincipalDoctorTarget([
      { id: "doc-1", name: "hadj djilani", isPrimary: true, visible: true },
    ]),
    { id: "doc-1", name: "hadj djilani" }
  );

  assert.deepEqual(
    resolveOrphanedPrincipalDoctorTarget([
      { id: "doc-1", name: "hadj djilani", isPrimary: true, visible: true },
      { id: "doc-2", name: "Dr. Amrani", isPrimary: false, visible: true },
    ]),
    { id: "doc-1", name: "hadj djilani" }
  );

  // Must NOT reassign when a Bencherki account still exists (even if hidden or non-primary)
  assert.equal(
    resolveOrphanedPrincipalDoctorTarget([
      { id: "doc-1", name: "hadj djilani", isPrimary: true, visible: true },
      { id: "doc-b", name: "Dr. Bencherki", isPrimary: false, visible: false },
    ]),
    null
  );

  // Ignores simulation doctors when resolving target
  assert.deepEqual(
    resolveOrphanedPrincipalDoctorTarget([
      { id: "doc-1", name: "hadj djilani", isPrimary: true, visible: true },
      { id: "sim-doc-1", name: "Dr. Amrani", isPrimary: false, visible: true },
    ]),
    { id: "doc-1", name: "hadj djilani" }
  );
});

test("shouldPromptPerformingDoctor and getOtherDoctorDisplayName treat orphaned Dr. Bencherki as hadj djilani", () => {
  const registeredDoctors = [
    { id: "doc-hadj", name: "hadj djilani", isPrimary: true, visible: true },
  ];
  const currentDoctor = { id: "doc-hadj", name: "hadj djilani", isPrimary: true };

  assert.equal(
    shouldPromptPerformingDoctor({
      patientDoctor: "Dr. Bencherki",
      currentDoctor,
      registeredDoctors,
      role: "doctor",
    }),
    false
  );

  assert.equal(
    getOtherDoctorDisplayName(
      "Dr. Bencherki",
      undefined,
      currentDoctor,
      "hadj djilani",
      "doctor",
      registeredDoctors
    ),
    null
  );

  // When a distinct colleague exists, prompting still works as expected
  const twoRealDoctors = [
    ...registeredDoctors,
    { id: "doc-amrani", name: "Dr. Amrani", isPrimary: false, visible: true },
  ];
  assert.equal(
    shouldPromptPerformingDoctor({
      patientDoctor: "Dr. Amrani",
      currentDoctor,
      registeredDoctors: twoRealDoctors,
      role: "doctor",
    }),
    true
  );

  const opts = getClinicPerformingDoctorOptions({
    patientDoctor: "Dr. Amrani",
    currentDoctor,
    registeredDoctors: twoRealDoctors,
  });
  assert.deepEqual(
    opts.map((o) => o.name),
    ["Dr. Amrani", "hadj djilani"]
  );
});

test("reconcileSqliteDoctorRecords migrates pre-existing orphaned Dr. Bencherki records to hadj djilani", () => {
  const db = createTestDb();
  try {
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 1)"
    ).run("doc-hadj", "hadj djilani", "hadj.djilani");

    db.prepare("INSERT INTO settings (key, value) VALUES ('clinicDoctorName', 'Dr. Bencherki')").run();
    const pRes = db
      .prepare("INSERT INTO patients (full_name, doctor) VALUES (?, ?)")
      .run("Patient Ancien", "Dr. Bencherki");
    const pOther = db
      .prepare("INSERT INTO patients (full_name, doctor) VALUES (?, ?)")
      .run("Patient Confrère", "Dr. Amrani");

    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-1",
      pRes.lastInsertRowid,
      "Soin",
      "Dr. Bencherki",
      null
    );
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-2",
      pRes.lastInsertRowid,
      "Extraction",
      "dr.bencherki",
      "doc-hadj"
    );
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-other",
      pOther.lastInsertRowid,
      "Prothèse",
      "Dr. Amrani",
      "doc-amrani"
    );

    db.prepare(
      "INSERT INTO appointments (id, patient_id, patient_name, date, time, doctor) VALUES (?, ?, ?, ?, ?, ?)"
    ).run("app-1", pRes.lastInsertRowid, "Patient Ancien", "2026-12-12", "10:00", "Dr. Bencherki");

    db.prepare(
      "INSERT INTO prescriptions (id, patient_id, date, medications, doctor) VALUES (?, ?, ?, ?, ?)"
    ).run("rx-1", pRes.lastInsertRowid, "2026-12-12", "[]", "Dr. Bencherki");

    const summary = reconcileSqliteDoctorRecords(db);
    assert.deepEqual(summary.reassignedTarget, { id: "doc-hadj", name: "hadj djilani" });
    assert.equal(summary.updatedTreatments, 2);
    assert.equal(summary.updatedPatients, 1);
    assert.equal(summary.updatedAppointments, 1);
    assert.equal(summary.updatedPrescriptions, 1);
    assert.equal(summary.updatedSettings, true);

    const tx1 = db.prepare("SELECT doctor, doctor_id FROM treatments WHERE id = 'tx-1'").get() as any;
    const tx2 = db.prepare("SELECT doctor, doctor_id FROM treatments WHERE id = 'tx-2'").get() as any;
    const txOther = db.prepare("SELECT doctor, doctor_id FROM treatments WHERE id = 'tx-other'").get() as any;
    const patient1 = db.prepare("SELECT doctor FROM patients WHERE id = ?").get(pRes.lastInsertRowid) as any;
    const patientOther = db.prepare("SELECT doctor FROM patients WHERE id = ?").get(pOther.lastInsertRowid) as any;
    const app1 = db.prepare("SELECT doctor FROM appointments WHERE id = 'app-1'").get() as any;
    const rx1 = db.prepare("SELECT doctor FROM prescriptions WHERE id = 'rx-1'").get() as any;
    const setting = db.prepare("SELECT value FROM settings WHERE key = 'clinicDoctorName'").get() as any;

    assert.equal(tx1.doctor, "hadj djilani");
    assert.equal(tx1.doctor_id, "doc-hadj");
    assert.equal(tx2.doctor, "hadj djilani");
    assert.equal(tx2.doctor_id, "doc-hadj");
    assert.equal(txOther.doctor, "Dr. Amrani");
    assert.equal(patient1.doctor, "hadj djilani");
    assert.equal(patientOther.doctor, "Dr. Amrani");
    assert.equal(app1.doctor, "hadj djilani");
    assert.equal(rx1.doctor, "hadj djilani");
    assert.equal(setting.value, "hadj djilani");
  } finally {
    db.close();
  }
});

test("reconcileSqliteDoctorRecords preserves Dr. Bencherki records when Dr. Bencherki still exists in doctors", () => {
  const db = createTestDb();
  try {
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 1)"
    ).run("doc-hadj", "hadj djilani", "hadj.djilani");
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 0)"
    ).run("doc-bencherki", "Dr. Bencherki", "bencherki");

    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-b",
      1,
      "Soin",
      "Dr. Bencherki",
      "doc-bencherki"
    );

    const summary = reconcileSqliteDoctorRecords(db);
    assert.equal(summary.reassignedTarget, null);
    assert.equal(summary.updatedTreatments, 0);

    const txB = db.prepare("SELECT doctor FROM treatments WHERE id = 'tx-b'").get() as any;
    assert.equal(txB.doctor, "Dr. Bencherki");
  } finally {
    db.close();
  }
});

test("cascadeDoctorRenameInSqlite updates all related records when renaming a doctor", () => {
  const db = createTestDb();
  try {
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 1)"
    ).run("doc-1", "hadj djilani", "hadj.djilani");
    db.prepare("INSERT INTO settings (key, value) VALUES ('clinicDoctorName', 'Dr. Bencherki')").run();
    const p = db.prepare("INSERT INTO patients (full_name, doctor) VALUES (?, ?)").run("Test Patient", "Dr. Bencherki");
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-rename",
      p.lastInsertRowid,
      "Implant",
      "Dr. Bencherki",
      null
    );
    db.prepare("INSERT INTO appointments (id, patient_id, patient_name, date, time, doctor) VALUES (?, ?, ?, ?, ?, ?)").run(
      "app-rename",
      p.lastInsertRowid,
      "Test Patient",
      "2026-12-12",
      "11:00",
      "Dr. Bencherki"
    );
    db.prepare("INSERT INTO prescriptions (id, patient_id, date, medications, doctor) VALUES (?, ?, ?, ?, ?)").run(
      "rx-rename",
      p.lastInsertRowid,
      "2026-12-12",
      "[]",
      "Dr. Bencherki"
    );

    const cascade = cascadeDoctorRenameInSqlite(db, {
      doctorId: "doc-1",
      previousName: "Dr. Bencherki",
      nextName: "hadj djilani",
      isPrimary: true,
    });

    assert.equal(cascade.updatedTreatments, 1);
    assert.equal(cascade.updatedPatients, 1);
    assert.equal(cascade.updatedAppointments, 1);
    assert.equal(cascade.updatedPrescriptions, 1);
    assert.equal(cascade.updatedClinicDoctorName, true);
  } finally {
    db.close();
  }
});

test("reconcileClientDoctorCollections & resolveEffectiveDoctorReference update cached records safely", () => {
  const doctors = [{ id: "doc-hadj", name: "hadj djilani", isPrimary: true, visible: true }];
  const resolved = resolveEffectiveDoctorReference("Dr. Bencherki", undefined, doctors);
  assert.deepEqual(resolved, {
    doctor: "hadj djilani",
    doctorId: "doc-hadj",
    reassignedFromLegacy: true,
  });

  const result = reconcileClientDoctorCollections({
    doctors,
    patients: [
      { id: "10", doctor: "Dr. Bencherki" },
      { id: "sim-wait-1", doctor: "Dr. Bencherki" },
    ],
    treatments: [
      { id: "t-1", patientId: "10", doctor: "Dr. Bencherki", doctorId: undefined },
    ],
    appointments: [
      { id: "a-1", patientId: "10", doctor: "bencherki" },
    ],
  });

  assert.equal(result.changed, true);
  assert.equal(result.patients[0].doctor, "hadj djilani");
  assert.equal(result.patients[1].doctor, "Dr. Bencherki");
  assert.equal(result.treatments[0].doctor, "hadj djilani");
  assert.equal(result.treatments[0].doctorId, "doc-hadj");
  assert.equal(result.appointments[0].doctor, "hadj djilani");
});

test("ensureDefaultPrincipalDoctorAdminInSqlite migrates untouched Dr. Bencherki primary to admin once and keeps primary visible", () => {
  const db = createTestDb();
  try {
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 0, 1)"
    ).run("doc-primary", "Dr. Bencherki", "bencherki");
    db.prepare("INSERT INTO settings (key, value) VALUES ('clinicDoctorName', 'Dr. Hadj Djilani')").run();

    const first = ensureDefaultPrincipalDoctorAdminInSqlite(db);
    assert.equal(first.migratedToAdmin, true);

    const rowAfterFirst = db
      .prepare("SELECT name, username, visible, is_primary FROM doctors WHERE id = 'doc-primary'")
      .get() as any;
    assert.equal(rowAfterFirst.name, "admin");
    assert.equal(rowAfterFirst.username, "admin");
    assert.equal(rowAfterFirst.visible, 1);
    assert.equal(rowAfterFirst.is_primary, 1);

    // Must not overwrite clinicDoctorName set by the practitioner
    const setting = db.prepare("SELECT value FROM settings WHERE key = 'clinicDoctorName'").get() as any;
    assert.equal(setting.value, "Dr. Hadj Djilani");

    // If user later explicitly renames admin -> Dr. Hadj Djilani, subsequent startups keep their chosen name
    db.prepare("UPDATE doctors SET name = 'Dr. Hadj Djilani', username = 'hadj.djilani' WHERE id = 'doc-primary'").run();
    const second = ensureDefaultPrincipalDoctorAdminInSqlite(db);
    assert.equal(second.migratedToAdmin, false);
    const rowAfterSecond = db.prepare("SELECT name FROM doctors WHERE id = 'doc-primary'").get() as any;
    assert.equal(rowAfterSecond.name, "Dr. Hadj Djilani");
  } finally {
    db.close();
  }
});

test("doctor treatment counts & management permissions enforce principal lock and colleague delete-only-when-zero-treatments", () => {
  const db = createTestDb();
  try {
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 1)"
    ).run("doc-admin", "admin", "admin");
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 0)"
    ).run("doc-colleague", "Dr. Amrani", "amrani");

    // Add 2 real treatments + 1 sim treatment for Dr. Amrani
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-c1",
      1,
      "Soin",
      "Dr. Amrani",
      "doc-colleague"
    );
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-c2",
      2,
      "Extraction",
      "Dr. Amrani",
      null
    );
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "sim-tx-1",
      "sim-wait-1",
      "Implant",
      "Dr. Amrani",
      "doc-colleague"
    );

    const counts = getDoctorTreatmentCountsInSqlite(db);
    assert.equal(counts["doc-admin"], 0);
    assert.equal(counts["doc-colleague"], 2);
    assert.equal(countDoctorTreatmentsInSqlite(db, "doc-colleague"), 2);
    assert.equal(
      countTreatmentsForDoctor({ id: "doc-colleague", name: "Dr. Amrani" }, [
        { id: "tx-c1", patientId: 1, doctor: "Dr. Amrani", doctorId: "doc-colleague" },
        { id: "sim-tx-1", patientId: "sim-wait-1", doctor: "Dr. Amrani", doctorId: "doc-colleague" },
      ]),
      1
    );

    // Principal cannot be hidden or deleted even with 0 treatments and 2 doctors
    const principalPerms = getDoctorManagementPermissions({
      doctor: { id: "doc-admin", name: "admin", isPrimary: true, visible: true },
      isCurrent: true,
      totalDoctors: 2,
      visibleDoctorsCount: 2,
      treatmentCount: 0,
    });
    assert.equal(principalPerms.canHide, false);
    assert.equal(principalPerms.canEdit, true);
    assert.equal(principalPerms.canDelete, false);
    assert.equal(principalPerms.deleteBlockedReason, "primary");

    // Colleague with 2 treatments CAN be hidden, CANNOT be deleted
    const colleagueWithTxPerms = getDoctorManagementPermissions({
      doctor: { id: "doc-colleague", name: "Dr. Amrani", isPrimary: false, visible: true },
      isCurrent: false,
      totalDoctors: 2,
      visibleDoctorsCount: 2,
      treatmentCount: countDoctorTreatmentsInSqlite(db, "doc-colleague"),
    });
    assert.equal(colleagueWithTxPerms.canHide, true);
    assert.equal(colleagueWithTxPerms.canEdit, true);
    assert.equal(colleagueWithTxPerms.canDelete, false);
    assert.equal(colleagueWithTxPerms.deleteBlockedReason, "has_treatments");

    // Delete all of Dr. Amrani's treatments -> now count is 0 and delete becomes allowed
    db.prepare("DELETE FROM treatments WHERE id IN ('tx-c1', 'tx-c2')").run();
    const afterDeleteCount = countDoctorTreatmentsInSqlite(db, "doc-colleague");
    assert.equal(afterDeleteCount, 0);

    const colleagueZeroTxPerms = getDoctorManagementPermissions({
      doctor: { id: "doc-colleague", name: "Dr. Amrani", isPrimary: false, visible: false },
      isCurrent: false,
      totalDoctors: 2,
      visibleDoctorsCount: 1,
      treatmentCount: afterDeleteCount,
    });
    assert.equal(colleagueZeroTxPerms.canHide, true);
    assert.equal(colleagueZeroTxPerms.canEdit, true);
    assert.equal(colleagueZeroTxPerms.canDelete, true);
    assert.equal(colleagueZeroTxPerms.deleteBlockedReason, null);

    // When Dr. Amrani is deleted, lingering patient/appointment references fall back to admin
    const p = db.prepare("INSERT INTO patients (full_name, doctor) VALUES (?, ?)").run("Patient X", "Dr. Amrani");
    db.prepare(
      "INSERT INTO appointments (id, patient_id, patient_name, date, time, doctor) VALUES (?, ?, ?, ?, ?, ?)"
    ).run("app-x", p.lastInsertRowid, "Patient X", "2026-12-12", "14:00", "Dr. Amrani");
    db.prepare("DELETE FROM doctors WHERE id = 'doc-colleague'").run();

    const reassigned = reassignDeletedDoctorReferencesInSqlite(db, { deletedDoctorName: "Dr. Amrani" });
    assert.equal(reassigned.updatedPatients, 1);
    assert.equal(reassigned.updatedAppointments, 1);
    const updatedPatient = db.prepare("SELECT doctor FROM patients WHERE id = ?").get(p.lastInsertRowid) as any;
    const updatedAppt = db.prepare("SELECT doctor FROM appointments WHERE id = 'app-x'").get() as any;
    assert.equal(updatedPatient.doctor, "admin");
    assert.equal(updatedAppt.doctor, "admin");
  } finally {
    db.close();
  }
});

test("replaces admin placeholder with hadj djilani once principal enters their name (no dual admin + principal selector)", () => {
  const registeredDoctors = [
    { id: "doc-hadj", name: "hadj djilani", isPrimary: true, visible: true },
  ];
  const currentDoctor = { id: "doc-hadj", name: "hadj djilani", isPrimary: true };

  // Pre-existing patient still stamped as 'admin' must resolve silently to 'hadj djilani'
  assert.equal(
    shouldPromptPerformingDoctor({
      patientDoctor: "admin",
      currentDoctor,
      registeredDoctors,
      role: "doctor",
    }),
    false
  );
  assert.equal(
    getOtherDoctorDisplayName(
      "admin",
      undefined,
      currentDoctor,
      "hadj djilani",
      "doctor",
      registeredDoctors
    ),
    null
  );
  assert.deepEqual(
    resolveEffectiveDoctorReference("admin", undefined, registeredDoctors),
    {
      doctor: "hadj djilani",
      doctorId: "doc-hadj",
      reassignedFromLegacy: true,
    }
  );

  // While principal is still untouched 'admin', keep 'admin' intact
  const stillAdminDoctors = [
    { id: "doc-admin", name: "admin", isPrimary: true, visible: true },
  ];
  assert.equal(resolveOrphanedPrincipalDoctorTarget(stillAdminDoctors), null);
  assert.deepEqual(
    resolveEffectiveDoctorReference("admin", undefined, stillAdminDoctors),
    {
      doctor: "admin",
      doctorId: "doc-admin",
      reassignedFromLegacy: false,
    }
  );
});

test("reconcileSqliteDoctorRecords migrates orphaned admin records to hadj djilani", () => {
  const db = createTestDb();
  try {
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 1)"
    ).run("doc-hadj", "hadj djilani", "hadj.djilani");

    db.prepare("INSERT INTO settings (key, value) VALUES ('clinicDoctorName', 'admin')").run();
    const pRes = db
      .prepare("INSERT INTO patients (full_name, doctor) VALUES (?, ?)")
      .run("Patient Admin", "admin");
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-admin-1",
      pRes.lastInsertRowid,
      "Soin",
      "admin",
      null
    );
    db.prepare(
      "INSERT INTO appointments (id, patient_id, patient_name, date, time, doctor) VALUES (?, ?, ?, ?, ?, ?)"
    ).run("app-admin-1", pRes.lastInsertRowid, "Patient Admin", "2026-12-12", "10:00", "admin");
    db.prepare(
      "INSERT INTO prescriptions (id, patient_id, date, medications, doctor) VALUES (?, ?, ?, ?, ?)"
    ).run("rx-admin-1", pRes.lastInsertRowid, "2026-12-12", "[]", "admin");

    const summary = reconcileSqliteDoctorRecords(db);
    assert.deepEqual(summary.reassignedTarget, { id: "doc-hadj", name: "hadj djilani" });
    assert.equal(summary.updatedTreatments, 1);
    assert.equal(summary.updatedPatients, 1);
    assert.equal(summary.updatedAppointments, 1);
    assert.equal(summary.updatedPrescriptions, 1);
    assert.equal(summary.updatedSettings, true);

    const patient = db.prepare("SELECT doctor FROM patients WHERE id = ?").get(pRes.lastInsertRowid) as any;
    const tx = db.prepare("SELECT doctor, doctor_id FROM treatments WHERE id = 'tx-admin-1'").get() as any;
    const app = db.prepare("SELECT doctor FROM appointments WHERE id = 'app-admin-1'").get() as any;
    const rx = db.prepare("SELECT doctor FROM prescriptions WHERE id = 'rx-admin-1'").get() as any;
    const setting = db.prepare("SELECT value FROM settings WHERE key = 'clinicDoctorName'").get() as any;

    assert.equal(patient.doctor, "hadj djilani");
    assert.equal(tx.doctor, "hadj djilani");
    assert.equal(tx.doctor_id, "doc-hadj");
    assert.equal(app.doctor, "hadj djilani");
    assert.equal(rx.doctor, "hadj djilani");
    assert.equal(setting.value, "hadj djilani");
  } finally {
    db.close();
  }
});

test("syncPrimaryDoctorNameFromClinicSettingsInSqlite promotes untouched admin to entered real name and never overwrites custom name", () => {
  const db = createTestDb();
  try {
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 1)"
    ).run("doc-primary", "admin", "admin");
    db.prepare(
      "INSERT INTO doctors (id, name, username, visible, is_primary) VALUES (?, ?, ?, 1, 0)"
    ).run("doc-colleague", "Autre Médecin", "hadj.djilani");

    const p = db.prepare("INSERT INTO patients (full_name, doctor) VALUES (?, ?)").run("Patient 1", "admin");
    db.prepare("INSERT INTO treatments (id, patient_id, type, doctor, doctor_id) VALUES (?, ?, ?, ?, ?)").run(
      "tx-1",
      p.lastInsertRowid,
      "Consultation",
      "admin",
      "doc-primary"
    );

    // Ignores placeholder 'admin' or empty values
    assert.equal(syncPrimaryDoctorNameFromClinicSettingsInSqlite(db, "").renamed, false);
    assert.equal(syncPrimaryDoctorNameFromClinicSettingsInSqlite(db, "admin").renamed, false);

    // Promotes untouched 'admin' -> 'hadj djilani' with unique username suffix if needed
    const promoted = syncPrimaryDoctorNameFromClinicSettingsInSqlite(db, "hadj djilani");
    assert.equal(promoted.renamed, true);
    assert.equal(promoted.previousName, "admin");
    assert.equal(promoted.nextName, "hadj djilani");

    const primaryAfter = db
      .prepare("SELECT name, username FROM doctors WHERE id = 'doc-primary'")
      .get() as any;
    assert.equal(primaryAfter.name, "hadj djilani");
    assert.equal(primaryAfter.username, "hadj.djilani.2");

    const patientAfter = db.prepare("SELECT doctor FROM patients WHERE id = ?").get(p.lastInsertRowid) as any;
    const txAfter = db.prepare("SELECT doctor FROM treatments WHERE id = 'tx-1'").get() as any;
    assert.equal(patientAfter.doctor, "hadj djilani");
    assert.equal(txAfter.doctor, "hadj djilani");

    // Subsequent clinic settings edits must NOT overwrite an already customized primary doctor
    const secondEdit = syncPrimaryDoctorNameFromClinicSettingsInSqlite(db, "Cabinet Dentaire El Amal");
    assert.equal(secondEdit.renamed, false);
    const primaryAfterSecond = db
      .prepare("SELECT name FROM doctors WHERE id = 'doc-primary'")
      .get() as any;
    assert.equal(primaryAfterSecond.name, "hadj djilani");
  } finally {
    db.close();
  }
});


