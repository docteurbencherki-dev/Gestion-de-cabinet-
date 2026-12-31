export interface DoctorDirectoryLike {
  id: string;
  name: string;
  isPrimary?: boolean | number;
  visible?: boolean | number;
}

export interface OrphanedPrincipalDoctorTarget {
  id: string;
  name: string;
}

export interface EffectiveDoctorResolution {
  doctor: string;
  doctorId?: string;
  reassignedFromLegacy: boolean;
}

export const normalizeDoctorIdentityKey = (name?: string | null): string =>
  String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/^(?:dr\.\s*|dr\s+|docteur\.?\s+)/i, "")
    .replace(/\s+/g, " ")
    .toLowerCase();

export const isLegacyDefaultPrincipalName = (name?: string | null): boolean => {
  const key = normalizeDoctorIdentityKey(name);
  return key === "bencherki" || key === "admin";
};

const isTruthyFlag = (val: boolean | number | undefined): boolean =>
  val === true || val === 1;

const isSimulationDoctorId = (id?: string | null): boolean =>
  String(id || "").trim().startsWith("sim-");

/**
 * Resolves the active non-placeholder principal doctor ONLY when the clinic no longer
 * has any registered doctor account matching "Bencherki" or "admin" (meaning it
 * was the temporary default principal before the clinic set/renamed their current
 * principal doctor, e.g. "hadj djilani").
 */
export const resolveOrphanedPrincipalDoctorTarget = <T extends DoctorDirectoryLike>(
  doctors: readonly T[] = []
): OrphanedPrincipalDoctorTarget | null => {
  const realDoctors = (doctors || []).filter(
    (d) => d && typeof d.name === "string" && d.name.trim().length > 0 && !isSimulationDoctorId(d.id)
  );
  if (realDoctors.length === 0) return null;

  // Never reassign if a registered account for "Bencherki" still exists (even hidden).
  const hasRegisteredBencherki = realDoctors.some((d) =>
    isLegacyDefaultPrincipalName(d.name)
  );
  if (hasRegisteredBencherki) return null;

  const primary =
    realDoctors.find((d) => isTruthyFlag(d.isPrimary)) ||
    (realDoctors.length === 1 ? realDoctors[0] : undefined);

  if (!primary || !primary.name.trim()) return null;
  if (isLegacyDefaultPrincipalName(primary.name)) return null;

  return {
    id: String(primary.id).trim(),
    name: primary.name.trim(),
  };
};

/**
 * Resolves a stored record's doctor reference against registered clinic doctors:
 * 1. Matches by doctorId first (catches renames even when doctor text is stale)
 * 2. Remaps orphaned legacy "Dr. Bencherki" to current principal when no Bencherki account exists
 * 3. Canonicalizes name/id when matching an existing registered doctor by normalized identity
 */
export const resolveEffectiveDoctorReference = <T extends DoctorDirectoryLike>(
  rawDoctor?: string | null,
  rawDoctorId?: string | null,
  doctors: readonly T[] = []
): EffectiveDoctorResolution => {
  const cleanName = typeof rawDoctor === "string" ? rawDoctor.trim() : "";
  const cleanId = rawDoctorId ? String(rawDoctorId).trim() : "";
  const realDoctors = (doctors || []).filter(
    (d) => d && typeof d.name === "string" && d.name.trim().length > 0 && !isSimulationDoctorId(d.id)
  );

  if (cleanId) {
    const byId = realDoctors.find((d) => String(d.id).trim() === cleanId);
    if (byId) {
      return {
        doctor: byId.name.trim(),
        doctorId: String(byId.id).trim(),
        reassignedFromLegacy:
          isLegacyDefaultPrincipalName(cleanName) &&
          !isLegacyDefaultPrincipalName(byId.name),
      };
    }
  }

  if (cleanName && isLegacyDefaultPrincipalName(cleanName)) {
    const orphanTarget = resolveOrphanedPrincipalDoctorTarget(doctors);
    if (orphanTarget) {
      return {
        doctor: orphanTarget.name,
        doctorId: orphanTarget.id,
        reassignedFromLegacy: true,
      };
    }
  }

  if (cleanName) {
    const norm = normalizeDoctorIdentityKey(cleanName);
    const byName = realDoctors.find(
      (d) => normalizeDoctorIdentityKey(d.name) === norm
    );
    if (byName) {
      return {
        doctor: byName.name.trim(),
        doctorId: String(byName.id).trim(),
        reassignedFromLegacy: false,
      };
    }
  }

  return {
    doctor: cleanName,
    ...(cleanId ? { doctorId: cleanId } : {}),
    reassignedFromLegacy: false,
  };
};

export interface RemapClientCollectionsResult<
  TPatient extends { id?: any; doctor?: string | null },
  TTreatment extends { id?: any; patientId?: any; doctor?: string | null; doctorId?: string | null },
  TAppointment extends { id?: any; patientId?: any; doctor?: string | null }
> {
  patients: TPatient[];
  treatments: TTreatment[];
  appointments: TAppointment[];
  changed: boolean;
}

export const reconcileClientDoctorCollections = <
  TPatient extends { id?: any; doctor?: string | null },
  TTreatment extends { id?: any; patientId?: any; doctor?: string | null; doctorId?: string | null },
  TAppointment extends { id?: any; patientId?: any; doctor?: string | null }
>(params: {
  doctors: readonly DoctorDirectoryLike[];
  patients: readonly TPatient[];
  treatments: readonly TTreatment[];
  appointments: readonly TAppointment[];
}): RemapClientCollectionsResult<TPatient, TTreatment, TAppointment> => {
  const { doctors, patients, treatments, appointments } = params;
  const orphanTarget = resolveOrphanedPrincipalDoctorTarget(doctors);
  const doctorById = new Map(
    (doctors || [])
      .filter((d) => d?.id && d?.name?.trim() && !isSimulationDoctorId(d.id))
      .map((d) => [String(d.id).trim(), d.name.trim()])
  );

  if (!orphanTarget && doctorById.size === 0) {
    return {
      patients: [...patients],
      treatments: [...treatments],
      appointments: [...appointments],
      changed: false,
    };
  }

  let changed = false;

  const nextPatients = patients.map((p) => {
    if (!p || isSimulationDoctorId(p.id)) return p;
    if (p.doctor && isLegacyDefaultPrincipalName(p.doctor) && orphanTarget) {
      if (p.doctor.trim() !== orphanTarget.name) {
        changed = true;
        return { ...p, doctor: orphanTarget.name };
      }
    }
    return p;
  });

  const nextTreatments = treatments.map((t) => {
    if (!t || isSimulationDoctorId(t.id) || isSimulationDoctorId(t.patientId)) return t;
    const txId = t.doctorId ? String(t.doctorId).trim() : "";
    if (txId && doctorById.has(txId)) {
      const currentName = doctorById.get(txId)!;
      if ((t.doctor || "").trim() !== currentName) {
        changed = true;
        return { ...t, doctor: currentName, doctorId: txId };
      }
      return t;
    }
    if (t.doctor && isLegacyDefaultPrincipalName(t.doctor) && orphanTarget) {
      changed = true;
      return {
        ...t,
        doctor: orphanTarget.name,
        doctorId: txId && doctorById.has(txId) ? txId : orphanTarget.id,
      };
    }
    return t;
  });

  const nextAppointments = appointments.map((a) => {
    if (!a || isSimulationDoctorId(a.id) || isSimulationDoctorId(a.patientId)) return a;
    if (a.doctor && isLegacyDefaultPrincipalName(a.doctor) && orphanTarget) {
      if (a.doctor.trim() !== orphanTarget.name) {
        changed = true;
        return { ...a, doctor: orphanTarget.name };
      }
    }
    return a;
  });

  return {
    patients: nextPatients,
    treatments: nextTreatments,
    appointments: nextAppointments,
    changed,
  };
};

export const DEFAULT_PRINCIPAL_DOCTOR_NAME = "admin";

export interface TreatmentAttributionLike {
  id?: any;
  patientId?: any;
  doctor?: string | null;
  doctorId?: string | null;
}

export const countTreatmentsForDoctor = (
  doctor: Pick<DoctorDirectoryLike, "id" | "name">,
  treatments: readonly TreatmentAttributionLike[] = []
): number => {
  const cleanId = String(doctor?.id || "").trim();
  const normDocName = normalizeDoctorIdentityKey(doctor?.name);
  if (!cleanId && !normDocName) return 0;

  let count = 0;
  for (const tx of treatments) {
    if (!tx || isSimulationDoctorId(tx.id) || isSimulationDoctorId(tx.patientId)) continue;
    const txDocId = tx.doctorId ? String(tx.doctorId).trim() : "";
    if (txDocId) {
      if (cleanId && txDocId === cleanId) {
        count++;
      }
      continue;
    }
    if (normDocName && normalizeDoctorIdentityKey(tx.doctor) === normDocName) {
      count++;
    }
  }
  return count;
};

export type DoctorDeleteBlockedReason =
  | "primary"
  | "current"
  | "last"
  | "has_treatments"
  | null;

export interface DoctorManagementPermissions {
  canHide: boolean;
  canEdit: boolean;
  canDelete: boolean;
  deleteBlockedReason: DoctorDeleteBlockedReason;
}

export const getDoctorManagementPermissions = (params: {
  doctor: Pick<DoctorDirectoryLike, "id" | "name" | "isPrimary" | "visible">;
  isCurrent: boolean;
  totalDoctors: number;
  visibleDoctorsCount: number;
  treatmentCount: number;
  readOnly?: boolean;
}): DoctorManagementPermissions => {
  const {
    doctor,
    isCurrent,
    totalDoctors,
    visibleDoctorsCount,
    treatmentCount,
    readOnly = false,
  } = params;

  const isPrimary = isTruthyFlag(doctor.isPrimary);
  const isVisible = doctor.visible !== false && doctor.visible !== 0;
  const isLastVisible = isVisible && visibleDoctorsCount <= 1;

  if (readOnly) {
    return {
      canHide: false,
      canEdit: false,
      canDelete: false,
      deleteBlockedReason: null,
    };
  }

  const canHide = !isPrimary && !isLastVisible;

  let deleteBlockedReason: DoctorDeleteBlockedReason = null;
  if (isPrimary) {
    deleteBlockedReason = "primary";
  } else if (isCurrent) {
    deleteBlockedReason = "current";
  } else if (totalDoctors <= 1) {
    deleteBlockedReason = "last";
  } else if (treatmentCount > 0) {
    deleteBlockedReason = "has_treatments";
  }

  return {
    canHide,
    canEdit: true,
    canDelete: deleteBlockedReason === null,
    deleteBlockedReason,
  };
};

