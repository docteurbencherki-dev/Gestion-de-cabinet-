import {
  getCoiffageKind,
  isCoiffageActName,
  isCustomMaterialActName,
  isEndoActName,
  isReconstructionActName,
  type CoiffageKind,
} from "./quickActsConfig";
import {
  hasImplantTreatment,
  hasCrownOnImplantTreatment,
} from "./implantOdontogramHelper";
import type {
  ToothClinicalCategoryKey,
  ToothExtractionType,
} from "./actShapeToothProps";

export interface ToothTreatmentLike {
  id?: string | number;
  patientId?: string | number;
  patient_id?: string | number;
  toothNumber?: string[] | string;
  tooth_number?: string[] | string;
  type?: string;
  acte_realise?: string;
  description?: string;
  motif?: string;
  origin_card_id?: string;
  isVersement?: boolean;
  status?: string;
  date?: string;
  created_at?: string;
}

function normalizeTreatmentSearchText(t: {
  acte_realise?: string;
  type?: string;
  description?: string;
}): string {
  return [t.acte_realise, t.type, t.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function splitTreatmentActParts(t: {
  acte_realise?: string;
  description?: string;
}): string[] {
  return [t.acte_realise, t.description]
    .filter(Boolean)
    .flatMap((text) =>
      String(text)
        .split(/\s+\+\s+/)
        .map((p) => p.trim())
        .filter(Boolean)
    );
}

function isRescellementActPart(norm: string): boolean {
  return /\brescellement\b|\brecellement\b|\bdescelle/.test(norm);
}

function isInlayCoreActPart(norm: string): boolean {
  return /\binlay[\s-]*core\b|\bfaux[\s-]*moignon\b/.test(norm);
}

function isCrownPreparationActPart(norm: string): boolean {
  if (!norm || /\bfacette\b/.test(norm)) return false;
  return (
    (/\bpreparation\b/.test(norm) &&
      !/\bpreparation\s+(canalaire|des\s+canaux)\b/.test(norm)) ||
    /\btail+e\b/.test(norm)
  );
}

function isPlacedCrownActPart(norm: string): boolean {
  if (!norm) return false;
  if (isRescellementActPart(norm) || isInlayCoreActPart(norm)) return false;
  if (/\bimplant\b/.test(norm) && !/\bcouronne\b/.test(norm)) return false;
  return /\bcouronne\b|\bceramo|\bzircone|\be-?max|\bbridge\b|\bprothese\b/.test(
    norm
  );
}

export function hasInlayCoreTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) =>
    splitTreatmentActParts(t).some((part) =>
      isInlayCoreActPart(normalizeActPartForSoinCheck(part))
    )
  );
}

export function hasPlacedCrownTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const parts = splitTreatmentActParts(t);
    const cleanType = normalizeTreatmentSearchText({ type: t.type });
    if (parts.length > 0) {
      return parts.some((part) =>
        isPlacedCrownActPart(normalizeActPartForSoinCheck(part))
      );
    }
    return (
      cleanType === "couronne" ||
      cleanType === "bridge" ||
      cleanType === "prothese"
    );
  });
}

export function hasCrownPreparationTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  if (hasPlacedCrownTreatment(treatments)) return false;
  return treatments.some((t) => {
    const parts = splitTreatmentActParts(t);
    return (
      parts.some((part) =>
        isCrownPreparationActPart(normalizeActPartForSoinCheck(part))
      ) &&
      !parts.some((part) =>
        /\bfacette\b/.test(normalizeActPartForSoinCheck(part))
      )
    );
  });
}

export function isProvisionalCrownActPart(norm: string): boolean {
  if (!norm) return false;
  if (isRescellementActPart(norm) || isInlayCoreActPart(norm)) return false;
  return /\bcouronne\b/.test(norm) && /\bprovisoire\b/.test(norm);
}

export function isDefinitivePlacedCrownActPart(norm: string): boolean {
  if (!norm) return false;
  if (!isPlacedCrownActPart(norm)) return false;
  return !/\bprovisoire\b/.test(norm);
}

export function hasProvisionalCrownTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  let hasProvisional = false;
  let hasDefinitive = false;
  for (const t of treatments) {
    const parts = splitTreatmentActParts(t);
    for (const part of parts) {
      const norm = normalizeActPartForSoinCheck(part);
      if (isProvisionalCrownActPart(norm)) {
        hasProvisional = true;
      } else if (isDefinitivePlacedCrownActPart(norm)) {
        hasDefinitive = true;
      }
    }
  }
  return hasProvisional && !hasDefinitive;
}

export function shouldShowProtheseCrownVisual(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  return hasPlacedCrownTreatment(treatments);
}

export function extractToothKeysFromTreatment(t: {
  toothNumber?: string[] | string;
  tooth_number?: string[] | string;
}): string[] {
  const raw = t?.toothNumber ?? t?.tooth_number;
  const parts: string[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      String(item)
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => parts.push(s));
    }
  } else if (typeof raw === "string" && raw.trim()) {
    raw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((s) => parts.push(s));
  }
  return Array.from(new Set(parts)).sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });
}

export function isObturationCanalaireTreatment(t: {
  acte_realise?: string;
  type?: string;
  description?: string;
}): boolean {
  const raw = normalizeTreatmentSearchText(t);
  if (!raw) return false;
  const withoutDes = raw.replace(/\bdesobturation\s+canalaire\b/g, "");
  return (
    /\bobturation\s+canalaire\b/.test(withoutDes) ||
    /\btraitement\s+endodontique\b/.test(withoutDes)
  );
}

export function hasEndoRootTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some(isObturationCanalaireTreatment);
}

export function getExtractionTypeFromTreatments(
  treatments?: Array<{
    acte_realise?: string;
    type?: string;
    description?: string;
    motif?: string;
  }>
): ToothExtractionType | null {
  if (!treatments || treatments.length === 0) return null;
  let hasAnyExtraction = false;
  for (const t of treatments) {
    const cleanType = (t.type || "").trim();
    if (
      cleanType === "Soin dentaire" ||
      cleanType === "Parodontologie" ||
      cleanType === "Prothèse" ||
      cleanType === "Orthodontie" ||
      cleanType === "Esthétique" ||
      cleanType === "Visite" ||
      cleanType === "Urgence" ||
      cleanType === "Couronne" ||
      cleanType === "Autre acte général"
    ) {
      continue;
    }
    const raw = normalizeTreatmentSearchText({
      acte_realise: `${t.acte_realise || ""} ${t.motif || ""}`,
      type: t.type,
      description: t.description,
    });
    if (!raw) continue;
    const isSurgeryOrExtraction =
      t.type === "Chirurgie" ||
      /\bchirurgi|\bextraction|\bavulsion|\balveol|\bsuture|\bجراحة|\bقلع/.test(raw);
    if (!isSurgeryOrExtraction) continue;
    hasAnyExtraction = true;
    if (
      /\bchirurgic|\blambeau|\bosteot|\balveolec|\bseparation\b|\bincluse\b|\bsuture/.test(
        raw
      )
    ) {
      return "chirurgicale";
    }
  }
  return hasAnyExtraction ? "simple" : null;
}

export function hasPreparedCanalsTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) =>
    /\bal+esage\b|\bdesobturation\b/.test(normalizeTreatmentSearchText(t))
  );
}

export function hasMedicatedCanalsTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const parts = [t.acte_realise, t.type, t.description]
      .filter(Boolean)
      .flatMap((text) =>
        String(text)
          .split(/\s+\+\s+/)
          .map((p) => p.trim())
          .filter(Boolean)
      );
    return parts.some((part) => {
      if (isCoiffageActName(part) || isCustomMaterialActName(part)) return false;
      const norm = normalizeActPartForSoinCheck(part);
      return (
        (/\bmedication\b/.test(norm) && /\bcanalaire\b|\bcanau/.test(norm)) ||
        /\bhydroxyde\s+de\s+calcium\b|\bca\(oh\)2\b/.test(norm)
      );
    });
  });
}

export function hasPulpotecTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const raw = normalizeTreatmentSearchText(t);
    return /\bpulpotec\b/.test(raw) || /\bpulpotomie\b/.test(raw);
  });
}

export function getCoiffagePulpaireKind(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): CoiffageKind | null {
  if (!treatments || treatments.length === 0) return null;
  let foundIndirect = false;
  for (const t of treatments) {
    const parts = splitTreatmentActParts(t);
    for (const part of parts) {
      const kind = getCoiffageKind(part);
      if (kind === "direct") return "direct";
      if (kind === "indirect") foundIndirect = true;
    }
  }
  return foundIndirect ? "indirect" : null;
}

export function hasCoiffagePulpaireTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  return getCoiffagePulpaireKind(treatments) !== null;
}

export function hasTemporaryDressingTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const raw = normalizeTreatmentSearchText(t);
    return (
      /\bcuretage\s*\+\s*pansement\b/.test(raw) ||
      /\bpansement\b/.test(raw) ||
      /\bcalmant\b/.test(raw) ||
      /\beugenate\b/.test(raw) ||
      /\birm\b/.test(raw) ||
      /\bcavit\b/.test(raw)
    );
  });
}

export function hasOpenToothTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const raw = normalizeTreatmentSearchText(t);
    return (
      /\blais{1,2}er\s+la\s+dent\s+ouverte\b/.test(raw) ||
      /\bdent\s+ouverte\b/.test(raw)
    );
  });
}

export function hasAccessCavityTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    if (isObturationCanalaireTreatment(t)) return true;
    const raw = normalizeTreatmentSearchText(t);
    return (
      /\bcavite\s*d['’ ]?\s*acces\b/.test(raw) ||
      /\bouverture\s+de\s+chambre\b/.test(raw) ||
      /\bal+esage\b/.test(raw) ||
      /\bdesobturation\b/.test(raw) ||
      /\blais{1,2}er\s+la\s+dent\s+ouverte\b/.test(raw) ||
      /\bdent\s+ouverte\b/.test(raw) ||
      /\bcuretage\s*\+\s*pansement\b(?!\s+provisoire)/.test(raw) ||
      /\bpulpectomie\b/.test(raw) ||
      /\bdevital/.test(raw) ||
      /\bmedication\b/.test(raw) ||
      /\btenon\b/.test(raw)
    );
  });
}

export type CoronalFillingMaterial =
  | "custom"
  | "amalgam"
  | "complex_composite"
  | "composite";

type CoronalFillingTreatmentInput = {
  id?: string | number;
  acte_realise?: string;
  type?: string;
  description?: string;
  date?: string;
  created_at?: string;
};

function parseFillingDateMs(raw?: string): { dayMs: number; exactMs: number } {
  if (!raw) return { dayMs: 0, exactMs: 0 };
  const s = String(raw).trim();
  if (!s) return { dayMs: 0, exactMs: 0 };

  const dmyMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    const utc = Date.UTC(year, month, day);
    if (Number.isFinite(utc)) return { dayMs: utc, exactMs: utc };
  }

  const ymdMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const parsed = new Date(s).getTime();
  if (Number.isFinite(parsed)) {
    if (ymdMatch) {
      const utc = Date.UTC(
        Number(ymdMatch[1]),
        Number(ymdMatch[2]) - 1,
        Number(ymdMatch[3])
      );
      return { dayMs: utc, exactMs: parsed };
    }
    const d = new Date(parsed);
    return {
      dayMs: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
      exactMs: parsed,
    };
  }

  return { dayMs: 0, exactMs: 0 };
}

function getFillingSortKey(
  t: CoronalFillingTreatmentInput,
  index: number
): {
  isPending: number;
  dayMs: number;
  createdMs: number;
  exactMs: number;
  index: number;
} {
  const idStr = String(t.id ?? "");
  const isPending = idStr === "__live_preview_pending__" ? 1 : 0;
  const fromDate = parseFillingDateMs(t.date);
  const fromCreatedAt = parseFillingDateMs(t.created_at);
  const dayMs = fromDate.dayMs || fromCreatedAt.dayMs || 0;
  const exactMs = fromDate.exactMs || fromCreatedAt.exactMs || 0;

  let createdMs = fromCreatedAt.exactMs || 0;
  const idMatch = idStr.match(/^(?:nt-)?(\d{10,13})(?:-|$)/);
  if (idMatch) {
    const n = Number(idMatch[1]);
    if (Number.isFinite(n) && n > createdMs) {
      createdMs = n;
    }
  }

  return { isPending, dayMs, createdMs, exactMs, index };
}

function classifyCoronalFillingFromTreatment(
  t: CoronalFillingTreatmentInput
): CoronalFillingMaterial | null {
  const rawActe = (t.acte_realise || "").trim();
  const partsSource = rawActe ? [rawActe] : t.description ? [t.description] : [];
  const parts = partsSource.flatMap((text) =>
    String(text)
      .split(/\s+\+\s+/)
      .map((p) => p.trim())
      .filter(Boolean)
  );

  let found: CoronalFillingMaterial | null = null;
  // Within a single treatment string, custom > amalgam > complex_composite > composite
  const priority: Record<CoronalFillingMaterial, number> = {
    custom: 4,
    amalgam: 3,
    complex_composite: 2,
    composite: 1,
  };

  for (const part of parts) {
    const norm = normalizeActPartForSoinCheck(part);
    if (!norm) continue;

    let mat: CoronalFillingMaterial | null = null;
    if (isCustomMaterialActName(part)) {
      mat = "custom";
    } else if (/\bamalgame\b/.test(norm)) {
      mat = "amalgam";
    } else if (isComplexCompositeActPart(part)) {
      mat = "complex_composite";
    } else if (
      !isEndoActName(norm) &&
      !isCoiffageActName(part) &&
      !/\bcoiffage\b/.test(norm) &&
      !/\binlay[\s-]*core\b|\bfaux[\s-]*moignon\b|\bfacette\b|\bstratification\b|\bblanchiment\b|\bonlay\b|\boverlay\b|\btenon\b|\bextraction\b|\bavulsion\b|\bcouronne\b|\bprothese\b|\bbridge\b|\bimplant\b/.test(
        norm
      ) &&
      (/\bobturation\s+(composite|definitive|coronaire)\b/.test(norm) ||
        /\bcomposite\b/.test(norm))
    ) {
      mat = "composite";
    }

    if (mat && (!found || priority[mat] > priority[found])) {
      found = mat;
    }
  }

  return found;
}

/**
 * Returns the most recent definitive coronal filling material on a tooth so that
 * replacing an older filling (e.g., an amalgam that fell out and was redone with
 * composite) hides the superseded material on the anatomical tooth diagram.
 */
export function resolveLatestCoronalFillingMaterial(
  treatments?: CoronalFillingTreatmentInput[]
): CoronalFillingMaterial | null {
  if (!treatments || treatments.length === 0) return null;

  let bestMaterial: CoronalFillingMaterial | null = null;
  let bestKey: ReturnType<typeof getFillingSortKey> | null = null;

  for (let i = 0; i < treatments.length; i++) {
    const t = treatments[i];
    if (!t) continue;
    const mat = classifyCoronalFillingFromTreatment(t);
    if (!mat) continue;

    const key = getFillingSortKey(t, i);
    const isNewer =
      !bestKey ||
      (key.isPending !== bestKey.isPending
        ? key.isPending > bestKey.isPending
        : key.dayMs !== bestKey.dayMs
        ? key.dayMs > bestKey.dayMs
        : key.createdMs !== bestKey.createdMs
        ? key.createdMs > bestKey.createdMs
        : key.exactMs !== bestKey.exactMs
        ? key.exactMs > bestKey.exactMs
        : key.index > bestKey.index);
    if (isNewer) {
      bestKey = key;
      bestMaterial = mat;
    }
  }

  return bestMaterial;
}

export function hasCustomMaterialFillingTreatment(
  treatments?: CoronalFillingTreatmentInput[]
): boolean {
  return resolveLatestCoronalFillingMaterial(treatments) === "custom";
}

export function hasAmalgamFillingTreatment(
  treatments?: CoronalFillingTreatmentInput[]
): boolean {
  return resolveLatestCoronalFillingMaterial(treatments) === "amalgam";
}

export function hasTenonPostTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => /\btenon\b/.test(normalizeTreatmentSearchText(t)));
}

function isComplexCompositeActPart(part: string): boolean {
  const norm = normalizeActPartForSoinCheck(part);
  if (!norm) return false;
  return (
    /\breconstitution\b/.test(norm) &&
    /\bcomposite\b/.test(norm) &&
    !/\bfacette\b/.test(norm)
  );
}

export function hasComplexCompositeTreatment(
  treatments?: CoronalFillingTreatmentInput[]
): boolean {
  return resolveLatestCoronalFillingMaterial(treatments) === "complex_composite";
}

export function hasOnlayTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const parts = [t.acte_realise, t.description]
      .filter(Boolean)
      .flatMap((text) =>
        String(text)
          .split(/\s+\+\s+/)
          .map((p) => p.trim())
          .filter(Boolean)
      );
    return parts.some((part) => {
      const norm = normalizeActPartForSoinCheck(part);
      return (
        /\bonlay\b/.test(norm) &&
        !/\binlay[\s-]*core\b|\bfaux[\s-]*moignon\b/.test(norm)
      );
    });
  });
}

export function hasOverlayTreatment(
  treatments?: Array<{ acte_realise?: string; type?: string; description?: string }>
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const parts = [t.acte_realise, t.description]
      .filter(Boolean)
      .flatMap((text) =>
        String(text)
          .split(/\s+\+\s+/)
          .map((p) => p.trim())
          .filter(Boolean)
      );
    return parts.some((part) => /\boverlay\b/.test(normalizeActPartForSoinCheck(part)));
  });
}

function normalizeActPartForSoinCheck(part: string): string {
  return (part || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function isExplicitDefinitiveSoinPart(part: string): boolean {
  const norm = normalizeActPartForSoinCheck(part);
  if (!norm) return false;
  if (norm === "soin dentaire" || norm === "soins dentaires") return false;
  if (isEndoActName(norm)) return false;
  if (isCoiffageActName(part) || /\bcoiffage\b/.test(norm)) return false;
  if (
    /\binlay[\s-]*core\b|\bfaux[\s-]*moignon\b|\bfacette\b|\bstratification\b|\bblanchiment\b/.test(
      norm
    )
  ) {
    return false;
  }
  if (isReconstructionActName(norm)) return true;
  if (isCustomMaterialActName(part)) return true;
  if (
    /\bextraction\b|\bavulsion\b|\bdetartrage\b|\bsurfacage\b|\bgingivectomie\b|\bpreparation\b|\bempreinte\b|\brescellement\b|\brecellement\b|\bcouronne\b|\bprothese\b|\bbridge\b|\bimplant\b/.test(
      norm
    )
  ) {
    return false;
  }
  return (
    /\bobturation\s+(composite|amalgame|definitive|coronaire)\b/.test(norm) ||
    /\bcomposite\b/.test(norm) ||
    /\bamalgame\b/.test(norm) ||
    /\bplombage\b/.test(norm) ||
    /\bverre\s+ionomere\b|\bcvi\b/.test(norm) ||
    /حشو|ترميم/.test(norm)
  );
}

export function hasDefinitiveSoinTreatment<
  T extends {
    acte_realise?: string;
    type?: string;
    description?: string;
    origin_card_id?: string;
  }
>(treatments?: T[], isSoinTreatment?: (t: T) => boolean): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    const rawActe = (t.acte_realise || "").trim();
    const parts = rawActe
      ? rawActe
          .split(/\s+\+\s+/)
          .map((p) => p.trim())
          .filter(Boolean)
      : [];

    if (isSoinTreatment && !isSoinTreatment(t)) {
      return parts.some((part) => isExplicitDefinitiveSoinPart(part));
    }
    if (
      t.origin_card_id === "cons" ||
      t.origin_card_id === "reconstitution" ||
      t.origin_card_id === "crown"
    ) {
      return true;
    }
    if (parts.length > 0) {
      return parts.some((part) => isExplicitDefinitiveSoinPart(part));
    }
    if (t.origin_card_id === "endo" || t.origin_card_id === "endoDone") {
      return false;
    }
    const fallback = (t.description || t.type || "").trim();
    if (!fallback) return false;
    return isExplicitDefinitiveSoinPart(fallback);
  });
}

export function getTreatmentClinicalCategoryKey(
  t: ToothTreatmentLike
): ToothClinicalCategoryKey {
  if (t.type === "Autre acte général" || t.type === "Urgence" || t.type === "Visite" || t.type === "Esthétique") {
    return "autre";
  }
  if (t.type === "Chirurgie") return "chirurgie";
  if (t.type === "Soin dentaire") return "soin";
  if (t.type === "Couronne" || t.type === "Prothèse" || t.type === "Bridge") {
    return "prothese";
  }
  if (t.type === "Parodontologie") return "parodontologie";
  if (t.type === "Orthodontie") return "odf";

  const typeStr = `${t.type || ""} ${t.acte_realise || ""}`.toLowerCase();
  if (
    typeStr.includes("extraction") ||
    typeStr.includes("avulsion") ||
    typeStr.includes("قلع") ||
    typeStr.includes("chirurgie") ||
    typeStr.includes("جراحة") ||
    typeStr.includes("alveo") ||
    typeStr.includes("alvéol") ||
    typeStr.includes("suture")
  ) {
    return "chirurgie";
  }
  if (
    typeStr.includes("urgence") ||
    typeStr.includes("abcès") ||
    typeStr.includes("abces") ||
    typeStr.includes("drainage") ||
    typeStr.includes("ouverture de chambre") ||
    typeStr.includes("visite") ||
    typeStr.includes("consultation") ||
    typeStr.includes("contrôle") ||
    typeStr.includes("controle") ||
    typeStr.includes("devis") ||
    typeStr.includes("bilan dentaire") ||
    typeStr.includes("lecture radio") ||
    typeStr.includes("certificat")
  ) {
    return "autre";
  }
  if (typeStr.includes("implant") || typeStr.includes("زرع")) {
    return "prothese";
  }
  if (
    typeStr.includes("soin") ||
    typeStr.includes("pulpotec") ||
    typeStr.includes("obturation") ||
    typeStr.includes("composite") ||
    typeStr.includes("amalgame") ||
    typeStr.includes("pansement") ||
    typeStr.includes("calmant") ||
    typeStr.includes("cavité") ||
    typeStr.includes("cavite") ||
    typeStr.includes("dent ouverte") ||
    typeStr.includes("endo") ||
    typeStr.includes("pulpectomie") ||
    typeStr.includes("onlay") ||
    typeStr.includes("overlay") ||
    typeStr.includes("علاج") ||
    typeStr.includes("عصب")
  ) {
    return "soin";
  }
  if (
    typeStr.includes("proth") ||
    typeStr.includes("couronne") ||
    typeStr.includes("bridge") ||
    typeStr.includes("inlay") ||
    typeStr.includes("طقم") ||
    typeStr.includes("تاج") ||
    typeStr.includes("جسر")
  ) {
    return "prothese";
  }
  if (
    typeStr.includes("détartrage") ||
    typeStr.includes("detartrage") ||
    typeStr.includes("parodont") ||
    (typeStr.includes("curetage") &&
      !typeStr.includes("alvéol") &&
      !typeStr.includes("alveol") &&
      !typeStr.includes("pansement") &&
      !typeStr.includes("calmant")) ||
    typeStr.includes("تنظيف")
  ) {
    return "parodontologie";
  }
  if (typeStr.includes("odf") || typeStr.includes("orthodontie") || typeStr.includes("تقويم")) {
    return "odf";
  }
  return "autre";
}

export interface BuildLiveToothPreviewInput {
  toothNum: string;
  patientId?: string | number;
  existingTreatments?: ToothTreatmentLike[];
  toothState?: string;
  pendingActeText?: string;
  pendingCategory?: string;
  editingTreatmentId?: string | number;
}

export interface LiveToothPreviewProps {
  toothNum: string;
  isCarie: boolean;
  isAbsent: boolean;
  isDelabre: boolean;
  hasTreatments: boolean;
  isImplant: boolean;
  isCrownOnImplant: boolean;
  isProvisionalCrown: boolean;
  isPreparedCrown: boolean;
  isInlayCore: boolean;
  isExtracted: boolean;
  extractionType: ToothExtractionType | null;
  isRootTreated: boolean;
  isCanalsMedicated: boolean;
  isCanalsPrepared: boolean;
  isPulpotec: boolean;
  isTemporaryDressing: boolean;
  isOpenTooth: boolean;
  isAccessCavity: boolean;
  isDefinitiveFilled: boolean;
  isAmalgamFilled: boolean;
  isCustomMaterialFilled: boolean;
  isComplexComposite: boolean;
  isOnlay: boolean;
  isOverlay: boolean;
  isTenonPost: boolean;
  hasCoiffagePulpaire: boolean;
  coiffageKind: CoiffageKind | null;
  categoryKey: ToothClinicalCategoryKey | null;
  hasPendingAct: boolean;
}

export function buildLiveToothPreviewProps({
  toothNum,
  patientId,
  existingTreatments = [],
  toothState,
  pendingActeText = "",
  pendingCategory = "",
  editingTreatmentId,
}: BuildLiveToothPreviewInput): LiveToothPreviewProps {
  const cleanTooth = toothNum.trim();
  const cleanPendingAct = pendingActeText.trim();
  const hasPendingAct = cleanPendingAct.length > 0;

  const filteredExisting = existingTreatments.filter((t) => {
    if (!t || t.isVersement) return false;
    if (
      editingTreatmentId !== undefined &&
      editingTreatmentId !== null &&
      String(t.id ?? "") === String(editingTreatmentId)
    ) {
      return false;
    }
    const pid = String(t.patientId || t.patient_id || "");
    if (pid && patientId !== undefined && patientId !== null && pid !== String(patientId)) {
      return false;
    }
    return extractToothKeysFromTreatment(t).includes(cleanTooth);
  });

  const pendingTreatment: ToothTreatmentLike | null = hasPendingAct
    ? {
        id: "__live_preview_pending__",
        toothNumber: cleanTooth ? [cleanTooth] : [],
        type: pendingCategory || undefined,
        acte_realise: cleanPendingAct,
      }
    : null;

  const allMatching = pendingTreatment
    ? [...filteredExisting, pendingTreatment]
    : filteredExisting;

  const implantTreatments = allMatching.filter((t) => hasImplantTreatment([t]));
  const regularTreatments = allMatching.filter((t) => !hasImplantTreatment([t]));
  const cellTreatments =
    implantTreatments.length > 0
      ? [...implantTreatments, ...regularTreatments]
      : regularTreatments;

  const hasTreatments = cellTreatments.length > 0;
  const isCarie = !hasTreatments && toothState === "carie";
  const isAbsent = !hasTreatments && toothState === "absent";
  const isDelabre = !hasTreatments && toothState === "delabre";

  const isImplant = implantTreatments.length > 0;
  const isCrownOnImplant = isImplant && hasCrownOnImplantTreatment(cellTreatments);
  const isProvisionalCrown = isCrownOnImplant
    ? hasProvisionalCrownTreatment(cellTreatments)
    : hasProvisionalCrownTreatment(regularTreatments);

  const surgeryTreatment = hasTreatments
    ? cellTreatments.find((t) => getTreatmentClinicalCategoryKey(t) === "chirurgie")
    : undefined;
  const protheseTreatment = hasTreatments
    ? cellTreatments.find((t) => getTreatmentClinicalCategoryKey(t) === "prothese")
    : undefined;

  const isExtracted = Boolean(surgeryTreatment) && !isImplant;
  const extractionType = isExtracted
    ? getExtractionTypeFromTreatments(cellTreatments)
    : null;

  const showProtheseCrown = shouldShowProtheseCrownVisual(regularTreatments);
  const isInlayCore =
    !isImplant && !isExtracted && hasInlayCoreTreatment(regularTreatments);
  const isPreparedCrown =
    !isImplant &&
    !isExtracted &&
    hasCrownPreparationTreatment(regularTreatments);

  const dominantCategoryKey = hasTreatments
    ? getTreatmentClinicalCategoryKey(
        isImplant
          ? protheseTreatment || implantTreatments[0] || cellTreatments[0]
          : surgeryTreatment || protheseTreatment || cellTreatments[0]
      )
    : null;

  const isDefinitiveFilled = hasDefinitiveSoinTreatment(
    regularTreatments,
    (t) => getTreatmentClinicalCategoryKey(t) === "soin"
  );

  const categoryKey: ToothClinicalCategoryKey | null = !hasTreatments
    ? null
    : isImplant
    ? "prothese"
    : surgeryTreatment
    ? "chirurgie"
    : showProtheseCrown
    ? "prothese"
    : isPreparedCrown
    ? null
    : dominantCategoryKey === "soin"
    ? isDefinitiveFilled
      ? "soin"
      : null
    : dominantCategoryKey === "prothese"
    ? null
    : dominantCategoryKey;

  return {
    toothNum: cleanTooth || "46",
    isCarie,
    isAbsent,
    isDelabre,
    hasTreatments,
    isImplant,
    isCrownOnImplant,
    isProvisionalCrown,
    isPreparedCrown,
    isInlayCore,
    isExtracted,
    extractionType,
    isRootTreated: hasEndoRootTreatment(regularTreatments),
    isCanalsMedicated: hasMedicatedCanalsTreatment(regularTreatments),
    isCanalsPrepared: hasPreparedCanalsTreatment(regularTreatments),
    isPulpotec: hasPulpotecTreatment(regularTreatments),
    isTemporaryDressing: hasTemporaryDressingTreatment(regularTreatments),
    isOpenTooth: hasOpenToothTreatment(regularTreatments),
    isAccessCavity: hasAccessCavityTreatment(regularTreatments),
    isDefinitiveFilled,
    isAmalgamFilled: hasAmalgamFillingTreatment(regularTreatments),
    isCustomMaterialFilled: hasCustomMaterialFillingTreatment(regularTreatments),
    isComplexComposite: hasComplexCompositeTreatment(regularTreatments),
    isOnlay: hasOnlayTreatment(regularTreatments),
    isOverlay: hasOverlayTreatment(regularTreatments),
    isTenonPost: hasTenonPostTreatment(regularTreatments),
    hasCoiffagePulpaire: hasCoiffagePulpaireTreatment(regularTreatments),
    coiffageKind: getCoiffagePulpaireKind(regularTreatments),
    categoryKey,
    hasPendingAct,
  };
}

export interface ToothCrownLayersInput {
  prostheticGumMode?: boolean;
  prostheticEndCap?: boolean;
  isAbsent?: boolean;
  isDelabre?: boolean;
  hasTreatments?: boolean;
  categoryKey?: ToothClinicalCategoryKey | null;
  isAccessCavity?: boolean;
  isOpenTooth?: boolean;
  isCanalsPrepared?: boolean;
  isCanalsMedicated?: boolean;
  isRootTreated?: boolean;
  isTenonPost?: boolean;
  isPulpotec?: boolean;
  isTemporaryDressing?: boolean;
  isDefinitiveFilled?: boolean;
  isAmalgamFilled?: boolean;
  isCustomMaterialFilled?: boolean;
  isComplexComposite?: boolean;
  isOnlay?: boolean;
  isOverlay?: boolean;
  isInlayCore?: boolean;
}

export interface ToothCrownLayers {
  hasDeepAccessHistory: boolean;
  hasPulpotomyHistory: boolean;
  showInlayCore: boolean;
  showIndirectCeramicRestoration: boolean;
  showDefinitiveFilling: boolean;
  showTemporaryDressing: boolean;
  showOpenSunkenCavity: boolean;
  showAccessMask: boolean;
}

/**
 * Resolves which coronal restoration/cavity SVG layers should render on a tooth.
 * Indirect partial/occlusal restorations (Onlay / Overlay) and cast inlay-cores
 * act as definitive seals, covering access cavities and temporary dressings.
 */
export function resolveToothCrownLayers({
  prostheticGumMode = false,
  prostheticEndCap = false,
  isAbsent = false,
  isDelabre = false,
  hasTreatments = false,
  categoryKey = null,
  isAccessCavity = false,
  isOpenTooth = false,
  isCanalsPrepared = false,
  isCanalsMedicated = false,
  isRootTreated = false,
  isTenonPost = false,
  isPulpotec = false,
  isTemporaryDressing = false,
  isDefinitiveFilled = false,
  isAmalgamFilled = false,
  isCustomMaterialFilled = false,
  isComplexComposite = false,
  isOnlay = false,
  isOverlay = false,
  isInlayCore = false,
}: ToothCrownLayersInput): ToothCrownLayers {
  const hasDeepAccessHistory = Boolean(
    isAccessCavity ||
      isOpenTooth ||
      isCanalsPrepared ||
      isCanalsMedicated ||
      isRootTreated ||
      isTenonPost
  );
  const hasPulpotomyHistory = Boolean(isPulpotec) && !hasDeepAccessHistory;

  const canShowCoronalRestoration =
    !prostheticGumMode &&
    !prostheticEndCap &&
    !isAbsent &&
    !isDelabre &&
    categoryKey !== "chirurgie";

  const showInlayCore = canShowCoronalRestoration && Boolean(isInlayCore);

  const showIndirectCeramicRestoration =
    canShowCoronalRestoration && !showInlayCore && Boolean(isOnlay || isOverlay);

  const showDefinitiveFilling =
    canShowCoronalRestoration &&
    !showInlayCore &&
    (!showIndirectCeramicRestoration ||
      Boolean(isComplexComposite || isAmalgamFilled || isCustomMaterialFilled)) &&
    Boolean(isDefinitiveFilled || (hasTreatments && categoryKey === "soin"));

  const hasDefinitiveCoronalSeal =
    showInlayCore || showDefinitiveFilling || showIndirectCeramicRestoration;

  const showTemporaryDressing =
    canShowCoronalRestoration &&
    !hasDefinitiveCoronalSeal &&
    Boolean(isTemporaryDressing);

  const showOpenSunkenCavity =
    canShowCoronalRestoration &&
    !hasDefinitiveCoronalSeal &&
    !isTemporaryDressing &&
    (hasDeepAccessHistory || hasPulpotomyHistory);

  return {
    hasDeepAccessHistory,
    hasPulpotomyHistory,
    showInlayCore,
    showIndirectCeramicRestoration,
    showDefinitiveFilling,
    showTemporaryDressing,
    showOpenSunkenCavity,
    showAccessMask: showOpenSunkenCavity || showTemporaryDressing,
  };
}


