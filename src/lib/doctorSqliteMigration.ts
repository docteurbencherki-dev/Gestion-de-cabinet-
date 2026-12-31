import {
  DoctorDirectoryLike,
  isLegacyDefaultPrincipalName,
  normalizeDoctorIdentityKey,
  resolveOrphanedPrincipalDoctorTarget,
} from "./legacyPrincipalDoctorMigration";

export interface SqliteReconciliationSummary {
  reassignedTarget: { id: string; name: string } | null;
  updatedTreatments: number;
  updatedPatients: number;
  updatedAppointments: number;
  updatedPrescriptions: number;
  updatedSettings: boolean;
}

export interface DoctorRenameCascadeSummary {
  updatedTreatments: number;
  updatedPatients: number;
  updatedAppointments: number;
  updatedPrescriptions: number;
  updatedClinicDoctorName: boolean;
}

const getNonSimDoctors = (db: any): DoctorDirectoryLike[] => {
  try {
    return db
      .prepare("SELECT id, name, visible, is_primary as isPrimary FROM doctors")
      .all() as DoctorDirectoryLike[];
  } catch {
    return [];
  }
};

/**
 * Ensures the unmodified legacy default principal account ("Dr. Bencherki" / "bencherki")
 * is migrated once to "admin" / "admin", and ensures every primary doctor remains visible.
 */
export const ensureDefaultPrincipalDoctorAdminInSqlite = (
  db: any
): { migratedToAdmin: boolean; forcedPrimaryVisible: boolean } => {
  const result = { migratedToAdmin: false, forcedPrimaryVisible: false };
  if (!db) return result;

  const runTx = db.transaction(() => {
    try {
      const migratedFlag = db
        .prepare("SELECT value FROM settings WHERE key = 'default_principal_admin_migrated'")
        .get() as { value?: string } | undefined;

      if (migratedFlag?.value !== "1") {
        const primary = db
          .prepare(
            "SELECT id, name, username, visible, is_primary FROM doctors WHERE is_primary = 1 ORDER BY created_at ASC LIMIT 1"
          )
          .get() as
          | {
              id: string;
              name: string;
              username: string;
              visible: number;
              is_primary: number;
            }
          | undefined;

        if (
          primary &&
          isLegacyDefaultPrincipalName(primary.name) &&
          String(primary.username || "").trim().toLowerCase() === "bencherki"
        ) {
          const adminUsernameConflict = db
            .prepare("SELECT id FROM doctors WHERE LOWER(username) = 'admin' AND id != ?")
            .get(primary.id) as { id?: string } | undefined;

          if (adminUsernameConflict) {
            db.prepare(
              "UPDATE doctors SET name = 'admin', visible = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
            ).run(primary.id);
          } else {
            db.prepare(
              "UPDATE doctors SET name = 'admin', username = 'admin', visible = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
            ).run(primary.id);
          }
          result.migratedToAdmin = true;
        }

        db.prepare(
          "INSERT OR REPLACE INTO settings (key, value) VALUES ('default_principal_admin_migrated', '1')"
        ).run();
      }
    } catch {}

    try {
      const visRes = db
        .prepare(
          "UPDATE doctors SET visible = 1, updated_at = CURRENT_TIMESTAMP WHERE is_primary = 1 AND visible != 1"
        )
        .run();
      if (visRes?.changes > 0) {
        result.forcedPrimaryVisible = true;
      }
    } catch {}
  });

  runTx();
  return result;
};

/**
 * Counts non-simulation clinical treatments performed per registered doctor.
 */
export const getDoctorTreatmentCountsInSqlite = (
  db: any,
  doctorsInput?: readonly DoctorDirectoryLike[]
): Record<string, number> => {
  const counts: Record<string, number> = {};
  if (!db) return counts;

  const doctors =
    doctorsInput && doctorsInput.length > 0
      ? [...doctorsInput]
      : getNonSimDoctors(db);

  const idSet = new Set<string>();
  const idByNormalizedName = new Map<string, string>();
  for (const doc of doctors) {
    if (!doc?.id) continue;
    const cleanId = String(doc.id).trim();
    if (!cleanId || cleanId.startsWith("sim-")) continue;
    counts[cleanId] = 0;
    idSet.add(cleanId);
    const normName = normalizeDoctorIdentityKey(doc.name);
    if (normName && !idByNormalizedName.has(normName)) {
      idByNormalizedName.set(normName, cleanId);
    }
  }

  if (idSet.size === 0) return counts;

  try {
    const txRows = db
      .prepare(
        "SELECT id, patient_id, doctor, doctor_id FROM treatments WHERE CAST(id AS TEXT) NOT LIKE 'sim-%' AND CAST(patient_id AS TEXT) NOT LIKE 'sim-%'"
      )
      .all() as Array<{
      id: string;
      patient_id: number | string;
      doctor: string | null;
      doctor_id: string | null;
    }>;

    for (const row of txRows) {
      const txDocId = row.doctor_id ? String(row.doctor_id).trim() : "";
      if (txDocId) {
        if (idSet.has(txDocId)) {
          counts[txDocId] = (counts[txDocId] || 0) + 1;
        }
        continue;
      }

      const normTxName = normalizeDoctorIdentityKey(row.doctor);
      if (normTxName && idByNormalizedName.has(normTxName)) {
        const matchedId = idByNormalizedName.get(normTxName)!;
        counts[matchedId] = (counts[matchedId] || 0) + 1;
      }
    }
  } catch {}

  return counts;
};

export const countDoctorTreatmentsInSqlite = (
  db: any,
  doctorId: string
): number => {
  const cleanId = String(doctorId || "").trim();
  if (!db || !cleanId) return 0;
  const counts = getDoctorTreatmentCountsInSqlite(db);
  return counts[cleanId] || 0;
};

/**
 * After deleting a colleague account with 0 treatments, reassign any lingering
 * patient/appointment/prescription references back to the active primary doctor.
 */
export const reassignDeletedDoctorReferencesInSqlite = (
  db: any,
  params: { deletedDoctorName: string }
): { updatedPatients: number; updatedAppointments: number; updatedPrescriptions: number } => {
  const summary = {
    updatedPatients: 0,
    updatedAppointments: 0,
    updatedPrescriptions: 0,
  };
  if (!db) return summary;

  const deletedNorm = normalizeDoctorIdentityKey(params.deletedDoctorName);
  if (!deletedNorm) return summary;

  const remaining = getNonSimDoctors(db);
  const stillExistsWithSameName = remaining.some(
    (d) => normalizeDoctorIdentityKey(d.name) === deletedNorm
  );
  if (stillExistsWithSameName) return summary;

  const primary =
    remaining.find((d) => d.isPrimary === true || d.isPrimary === 1) ||
    remaining[0];
  if (!primary?.name?.trim()) return summary;
  const targetName = primary.name.trim();

  const runTx = db.transaction(() => {
    try {
      const patientRows = db
        .prepare("SELECT id, doctor FROM patients WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
        .all() as Array<{ id: number | string; doctor: string }>;
      const stmt = db.prepare("UPDATE patients SET doctor = ? WHERE id = ?");
      for (const p of patientRows) {
        if (normalizeDoctorIdentityKey(p.doctor) === deletedNorm) {
          stmt.run(targetName, p.id);
          summary.updatedPatients++;
        }
      }
    } catch {}

    try {
      const appRows = db
        .prepare("SELECT id, doctor FROM appointments WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
        .all() as Array<{ id: string; doctor: string }>;
      const stmt = db.prepare("UPDATE appointments SET doctor = ? WHERE id = ?");
      for (const a of appRows) {
        if (normalizeDoctorIdentityKey(a.doctor) === deletedNorm) {
          stmt.run(targetName, a.id);
          summary.updatedAppointments++;
        }
      }
    } catch {}

    try {
      const rxRows = db
        .prepare("SELECT id, doctor FROM prescriptions WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
        .all() as Array<{ id: string; doctor: string }>;
      const stmt = db.prepare("UPDATE prescriptions SET doctor = ? WHERE id = ?");
      for (const rx of rxRows) {
        if (normalizeDoctorIdentityKey(rx.doctor) === deletedNorm) {
          stmt.run(targetName, rx.id);
          summary.updatedPrescriptions++;
        }
      }
    } catch {}
  });

  runTx();
  return summary;
};

/**
 * Reconciles orphaned legacy "Dr. Bencherki" records and stale doctor_id -> doctor names
 * across treatments, patients, appointments, prescriptions, and clinicDoctorName setting.
 */
export const reconcileSqliteDoctorRecords = (db: any): SqliteReconciliationSummary => {
  const summary: SqliteReconciliationSummary = {
    reassignedTarget: null,
    updatedTreatments: 0,
    updatedPatients: 0,
    updatedAppointments: 0,
    updatedPrescriptions: 0,
    updatedSettings: false,
  };
  if (!db) return summary;

  const doctors = getNonSimDoctors(db);
  if (doctors.length === 0) return summary;

  const doctorById = new Map<string, DoctorDirectoryLike>();
  for (const d of doctors) {
    if (d?.id && d?.name?.trim()) {
      doctorById.set(String(d.id).trim(), d);
    }
  }

  const orphanTarget = resolveOrphanedPrincipalDoctorTarget(doctors);
  summary.reassignedTarget = orphanTarget;

  const runTx = db.transaction(() => {
    // 1. Reconcile treatments (by doctor_id sync AND orphaned legacy "Bencherki" reassignment)
    try {
      const txRows = db
        .prepare("SELECT id, doctor, doctor_id FROM treatments WHERE CAST(id AS TEXT) NOT LIKE 'sim-%'")
        .all() as Array<{ id: string; doctor: string | null; doctor_id: string | null }>;

      const updateTxStmt = db.prepare(
        "UPDATE treatments SET doctor = ?, doctor_id = ? WHERE id = ?"
      );

      for (const row of txRows) {
        const txDocId = row.doctor_id ? String(row.doctor_id).trim() : "";
        const txDocName = (row.doctor || "").trim();

        if (txDocId && doctorById.has(txDocId)) {
          const matched = doctorById.get(txDocId)!;
          if (txDocName !== matched.name.trim()) {
            updateTxStmt.run(matched.name.trim(), txDocId, row.id);
            summary.updatedTreatments++;
          }
          continue;
        }

        if (orphanTarget && txDocName && isLegacyDefaultPrincipalName(txDocName)) {
          updateTxStmt.run(orphanTarget.name, orphanTarget.id, row.id);
          summary.updatedTreatments++;
        }
      }
    } catch {}

    if (orphanTarget) {
      // 2. Reconcile patients.doctor
      try {
        const patientRows = db
          .prepare("SELECT id, doctor FROM patients WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
          .all() as Array<{ id: number | string; doctor: string }>;
        const updatePatientStmt = db.prepare("UPDATE patients SET doctor = ? WHERE id = ?");
        for (const p of patientRows) {
          if (isLegacyDefaultPrincipalName(p.doctor) && p.doctor.trim() !== orphanTarget.name) {
            updatePatientStmt.run(orphanTarget.name, p.id);
            summary.updatedPatients++;
          }
        }
      } catch {}

      // 3. Reconcile appointments.doctor
      try {
        const appRows = db
          .prepare("SELECT id, doctor FROM appointments WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
          .all() as Array<{ id: string; doctor: string }>;
        const updateAppStmt = db.prepare("UPDATE appointments SET doctor = ? WHERE id = ?");
        for (const a of appRows) {
          if (isLegacyDefaultPrincipalName(a.doctor) && a.doctor.trim() !== orphanTarget.name) {
            updateAppStmt.run(orphanTarget.name, a.id);
            summary.updatedAppointments++;
          }
        }
      } catch {}

      // 4. Reconcile prescriptions.doctor
      try {
        const rxRows = db
          .prepare("SELECT id, doctor FROM prescriptions WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
          .all() as Array<{ id: string; doctor: string }>;
        const updateRxStmt = db.prepare("UPDATE prescriptions SET doctor = ? WHERE id = ?");
        for (const rx of rxRows) {
          if (isLegacyDefaultPrincipalName(rx.doctor) && rx.doctor.trim() !== orphanTarget.name) {
            updateRxStmt.run(orphanTarget.name, rx.id);
            summary.updatedPrescriptions++;
          }
        }
      } catch {}

      // 5. Reconcile settings.clinicDoctorName if still holding legacy "Dr. Bencherki"
      try {
        const docSetting = db
          .prepare("SELECT value FROM settings WHERE key = 'clinicDoctorName'")
          .get() as { value?: string } | undefined;
        if (
          docSetting?.value &&
          isLegacyDefaultPrincipalName(docSetting.value) &&
          docSetting.value.trim() !== orphanTarget.name
        ) {
          db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('clinicDoctorName', ?)").run(
            orphanTarget.name
          );
          summary.updatedSettings = true;
        }
      } catch {}
    }
  });

  runTx();
  return summary;
};

/**
 * Cascades an explicit doctor account rename (existing.name -> nextName) across all
 * historical treatments, patients, appointments, prescriptions, and clinicDoctorName.
 */
export const cascadeDoctorRenameInSqlite = (
  db: any,
  params: {
    doctorId: string;
    previousName: string;
    nextName: string;
    isPrimary: boolean;
  }
): DoctorRenameCascadeSummary => {
  const result: DoctorRenameCascadeSummary = {
    updatedTreatments: 0,
    updatedPatients: 0,
    updatedAppointments: 0,
    updatedPrescriptions: 0,
    updatedClinicDoctorName: false,
  };
  if (!db) return result;

  const cleanId = String(params.doctorId || "").trim();
  const cleanPrev = String(params.previousName || "").trim();
  const cleanNext = String(params.nextName || "").trim();
  if (!cleanId || !cleanNext) return result;

  const prevIdentity = normalizeDoctorIdentityKey(cleanPrev);

  const runTx = db.transaction(() => {
    // 1. Treatments linked by doctor_id OR matching previous doctor identity (when unassigned or assigned to same id)
    try {
      const txRows = db
        .prepare("SELECT id, doctor, doctor_id FROM treatments WHERE CAST(id AS TEXT) NOT LIKE 'sim-%'")
        .all() as Array<{ id: string; doctor: string | null; doctor_id: string | null }>;
      const updateTxStmt = db.prepare(
        "UPDATE treatments SET doctor = ?, doctor_id = ? WHERE id = ?"
      );
      for (const row of txRows) {
        const rowId = row.doctor_id ? String(row.doctor_id).trim() : "";
        const matchesById = rowId === cleanId;
        const matchesByName =
          Boolean(prevIdentity) &&
          normalizeDoctorIdentityKey(row.doctor) === prevIdentity &&
          (!rowId || rowId === cleanId);

        if (matchesById || matchesByName) {
          if ((row.doctor || "").trim() !== cleanNext || rowId !== cleanId) {
            updateTxStmt.run(cleanNext, cleanId, row.id);
            result.updatedTreatments++;
          }
        }
      }
    } catch {}

    // 2. Patients matching previous name
    if (prevIdentity) {
      try {
        const patientRows = db
          .prepare("SELECT id, doctor FROM patients WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
          .all() as Array<{ id: number | string; doctor: string }>;
        const updatePatientStmt = db.prepare("UPDATE patients SET doctor = ? WHERE id = ?");
        for (const p of patientRows) {
          if (normalizeDoctorIdentityKey(p.doctor) === prevIdentity && p.doctor.trim() !== cleanNext) {
            updatePatientStmt.run(cleanNext, p.id);
            result.updatedPatients++;
          }
        }
      } catch {}

      // 3. Appointments matching previous name
      try {
        const appRows = db
          .prepare("SELECT id, doctor FROM appointments WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
          .all() as Array<{ id: string; doctor: string }>;
        const updateAppStmt = db.prepare("UPDATE appointments SET doctor = ? WHERE id = ?");
        for (const a of appRows) {
          if (normalizeDoctorIdentityKey(a.doctor) === prevIdentity && a.doctor.trim() !== cleanNext) {
            updateAppStmt.run(cleanNext, a.id);
            result.updatedAppointments++;
          }
        }
      } catch {}

      // 4. Prescriptions matching previous name
      try {
        const rxRows = db
          .prepare("SELECT id, doctor FROM prescriptions WHERE doctor IS NOT NULL AND TRIM(doctor) != '' AND CAST(id AS TEXT) NOT LIKE 'sim-%'")
          .all() as Array<{ id: string; doctor: string }>;
        const updateRxStmt = db.prepare("UPDATE prescriptions SET doctor = ? WHERE id = ?");
        for (const rx of rxRows) {
          if (normalizeDoctorIdentityKey(rx.doctor) === prevIdentity && rx.doctor.trim() !== cleanNext) {
            updateRxStmt.run(cleanNext, rx.id);
            result.updatedPrescriptions++;
          }
        }
      } catch {}
    }

    // 5. Sync clinicDoctorName if renaming primary doctor
    if (params.isPrimary) {
      try {
        const row = db
          .prepare("SELECT value FROM settings WHERE key = 'clinicDoctorName'")
          .get() as { value?: string } | undefined;
        const currentSettingNorm = normalizeDoctorIdentityKey(row?.value);
        if (
          !row?.value?.trim() ||
          currentSettingNorm === prevIdentity ||
          isLegacyDefaultPrincipalName(row?.value)
        ) {
          db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('clinicDoctorName', ?)").run(
            cleanNext
          );
          result.updatedClinicDoctorName = true;
        }
      } catch {}
    }
  });

  runTx();
  return result;
};

export interface SyncPrimaryDoctorFromSettingsResult {
  renamed: boolean;
  doctorId?: string;
  previousName?: string;
  nextName?: string;
  cascadeSummary?: DoctorRenameCascadeSummary;
  reconcileSummary?: SqliteReconciliationSummary;
}

const toSlugDoctorUsername = (rawName: string): string => {
  const cleaned = String(rawName || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/^(?:dr\.\s*|dr\s+|docteur\.?\s+)/i, "")
    .replace(/[^a-z0-9._-]+/g, ".")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+|\.+$/g, "");
  if (cleaned.length >= 2) {
    return cleaned.slice(0, 60);
  }
  return "medecin";
};

const buildUniqueDoctorUsernameForSqlite = (
  db: any,
  rawName: string,
  excludeDoctorId: string
): string => {
  const base = toSlugDoctorUsername(rawName);
  let candidate = base;
  let suffix = 2;
  const checkStmt = db.prepare(
    "SELECT id FROM doctors WHERE LOWER(username) = LOWER(?) AND id != ?"
  );
  while (checkStmt.get(candidate, excludeDoctorId)) {
    const tail = `.${suffix}`;
    candidate = `${base.slice(0, Math.max(2, 60 - tail.length))}${tail}`;
    suffix++;
  }
  return candidate;
};

/**
 * When the clinic practitioner name (clinicDoctorName) is saved with a real name
 * while the primary doctor account is still untouched ("admin" or "Dr. Bencherki"),
 * promote that primary account to the entered real name and cascade all records.
 */
export const syncPrimaryDoctorNameFromClinicSettingsInSqlite = (
  db: any,
  rawClinicDoctorName: unknown
): SyncPrimaryDoctorFromSettingsResult => {
  if (!db || typeof rawClinicDoctorName !== "string") {
    return { renamed: false };
  }

  const nextName = rawClinicDoctorName.trim();
  if (nextName.length < 2 || nextName.length > 120) {
    return { renamed: false };
  }
  if (isLegacyDefaultPrincipalName(nextName)) {
    return { renamed: false };
  }

  let outcome: SyncPrimaryDoctorFromSettingsResult = { renamed: false };

  const runTx = db.transaction(() => {
    const primary = db
      .prepare(
        "SELECT id, name, username, visible, is_primary FROM doctors WHERE is_primary = 1 ORDER BY created_at ASC LIMIT 1"
      )
      .get() as
      | {
          id: string;
          name: string;
          username: string;
          visible: number;
          is_primary: number;
        }
      | undefined;

    if (!primary || !isLegacyDefaultPrincipalName(primary.name)) {
      return;
    }

    if (normalizeDoctorIdentityKey(primary.name) === normalizeDoctorIdentityKey(nextName)) {
      return;
    }

    const currentUsernameNorm = String(primary.username || "").trim().toLowerCase();
    const shouldReplaceUsername =
      currentUsernameNorm === "admin" || currentUsernameNorm === "bencherki";
    const nextUsername = shouldReplaceUsername
      ? buildUniqueDoctorUsernameForSqlite(db, nextName, primary.id)
      : primary.username;

    db.prepare(
      "UPDATE doctors SET name = ?, username = ?, visible = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).run(nextName, nextUsername, primary.id);

    const cascadeSummary = cascadeDoctorRenameInSqlite(db, {
      doctorId: primary.id,
      previousName: primary.name,
      nextName,
      isPrimary: true,
    });
    const reconcileSummary = reconcileSqliteDoctorRecords(db);

    outcome = {
      renamed: true,
      doctorId: primary.id,
      previousName: primary.name,
      nextName,
      cascadeSummary,
      reconcileSummary,
    };
  });

  runTx();
  return outcome;
};

