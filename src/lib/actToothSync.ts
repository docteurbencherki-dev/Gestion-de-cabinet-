import { Treatment } from "../types";
import { normalizeToothKeys } from "../logic";

const VALID_FDI_TEETH = new Set<string>([
  "11", "12", "13", "14", "15", "16", "17", "18",
  "21", "22", "23", "24", "25", "26", "27", "28",
  "31", "32", "33", "34", "35", "36", "37", "38",
  "41", "42", "43", "44", "45", "46", "47", "48",
  "51", "52", "53", "54", "55",
  "61", "62", "63", "64", "65",
  "71", "72", "73", "74", "75",
  "81", "82", "83", "84", "85",
]);

export function isValidFdiToothNumber(raw: string): boolean {
  const clean = String(raw || "").trim();
  return VALID_FDI_TEETH.has(clean);
}

export function getCanonicalToothKey(
  teethOrTreatment: Treatment | string[] | string | null | undefined
): string {
  if (!teethOrTreatment) return "";
  if (typeof teethOrTreatment === "string" || Array.isArray(teethOrTreatment)) {
    return normalizeToothKeys({ toothNumber: teethOrTreatment }).join(",");
  }
  return normalizeToothKeys(teethOrTreatment).join(",");
}

export function hasToothNumberChanged(
  prevTeeth: string[] | string | null | undefined,
  nextTeeth: string[] | string | null | undefined
): boolean {
  return getCanonicalToothKey(prevTeeth) !== getCanonicalToothKey(nextTeeth);
}

export interface FindActSiblingParams {
  sourceTreatment: Treatment;
  allTreatments: Treatment[];
  patientId?: string | number | null;
}

/**
 * Finds all sibling sessions (clinical acts and linked versements) belonging
 * to the same act as `sourceTreatment`, independent of any new tooth number
 * selected during editing.
 */
export function findActSiblingTreatments({
  sourceTreatment,
  allTreatments,
  patientId,
}: FindActSiblingParams): Treatment[] {
  if (!sourceTreatment || !Array.isArray(allTreatments)) return [];

  const sourceId = String(sourceTreatment.id || "").trim();
  const sourceGroupId = String(sourceTreatment.groupId || "").trim();
  const isPrescriptionGroupId = sourceGroupId.startsWith("rx_");
  const sourceToothKey = getCanonicalToothKey(sourceTreatment);
  const resolvedPatientId =
    patientId !== undefined && patientId !== null && String(patientId).trim() !== ""
      ? String(patientId).trim()
      : String(sourceTreatment.patientId || (sourceTreatment as any).patient_id || "").trim();

  return allTreatments.filter((t) => {
    if (!t) return false;
    const tId = String(t.id || "").trim();
    if (sourceId && tId === sourceId) return false;

    const tPatientId = String(t.patientId || (t as any).patient_id || "").trim();
    if (resolvedPatientId && tPatientId && tPatientId !== resolvedPatientId) {
      return false;
    }

    const tGroupId = String(t.groupId || "").trim();
    const tToothKey = getCanonicalToothKey(t);

    if (sourceGroupId) {
      if (tGroupId === sourceGroupId) {
        return isPrescriptionGroupId ? Boolean(sourceToothKey) && tToothKey === sourceToothKey : true;
      }
      if (tId === sourceGroupId) {
        return isPrescriptionGroupId ? Boolean(sourceToothKey) && tToothKey === sourceToothKey : true;
      }
      if (sourceId && tGroupId === sourceId) {
        return true;
      }
      return false;
    }

    // Legacy ungrouped treatment: include versements/children pointing to sourceId
    if (sourceId && tGroupId === sourceId) {
      return true;
    }

    // Otherwise match other ungrouped legacy sessions on the exact same tooth
    if (!tGroupId && sourceToothKey && tToothKey === sourceToothKey) {
      return true;
    }

    return false;
  });
}

/**
 * Resolves a single shared groupId for an edited act and its siblings so they
 * remain grouped together after a tooth change without merging into unrelated acts.
 */
export function resolveActSharedGroupId(
  sourceTreatment: Treatment,
  siblings: Treatment[],
  fallbackGroupId: string
): string {
  const sourceGroupId = String(sourceTreatment.groupId || "").trim();
  if (sourceGroupId) return sourceGroupId;

  const siblingClinical = siblings.find((s) => !s.isVersement && String(s.groupId || "").trim());
  if (siblingClinical?.groupId) return String(siblingClinical.groupId).trim();

  const siblingWithGroup = siblings.find((s) => String(s.groupId || "").trim());
  if (siblingWithGroup?.groupId) return String(siblingWithGroup.groupId).trim();

  return fallbackGroupId;
}

/**
 * Computes updated toothStates when moving an act from `oldTooth` to `newTooth`.
 * Transfers "termine" when the old tooth has no remaining treatments.
 */
export function computeToothStatesAfterMove<T extends string>(
  currentStates: Record<string, T>,
  oldTooth: string,
  newTooth: string,
  oldToothStillHasTreatments: boolean
): { nextStates: Record<string, T>; changed: boolean } {
  const nextStates: Record<string, T> = { ...currentStates };
  let changed = false;

  if (oldTooth && newTooth && oldTooth !== newTooth && !oldToothStillHasTreatments) {
    if (nextStates[oldTooth] === "termine") {
      if (!nextStates[newTooth]) {
        nextStates[newTooth] = nextStates[oldTooth];
      }
      delete nextStates[oldTooth];
      changed = true;
    }
  }

  return { nextStates, changed };
}
