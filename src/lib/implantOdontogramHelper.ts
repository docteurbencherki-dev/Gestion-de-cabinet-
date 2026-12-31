export interface ImplantContextInput {
  isGeneralAct?: boolean;
  specialtySubType?: string;
  initialActe?: string;
  acteRealise?: string;
  initialTreatment?: {
    type?: string;
    acte_realise?: string;
    description?: string;
  } | null;
}

const IMPLANT_PATTERN = /implant|زرع/i;

export function isImplantContext({
  isGeneralAct = false,
  specialtySubType = "",
  initialActe = "",
  acteRealise = "",
  initialTreatment = null,
}: ImplantContextInput): boolean {
  if (isGeneralAct) return false;
  if (specialtySubType.trim().toLowerCase() === "implant") {
    return true;
  }
  const combined = [
    acteRealise,
    initialActe,
    initialTreatment?.acte_realise,
    initialTreatment?.description,
  ]
    .filter(Boolean)
    .join(" ");
  return IMPLANT_PATTERN.test(combined);
}

export function parseSelectedTeeth(toothNumber: string): string[] {
  if (!toothNumber) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of toothNumber.split(/[\s,]+/)) {
    const clean = raw.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
  }
  return result;
}

export function sortTeethFdi(teeth: string[]): string[] {
  return [...teeth].sort((a, b) => {
    const numA = parseInt(a, 10);
    const numB = parseInt(b, 10);
    if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
    return a.localeCompare(b);
  });
}

export function toggleImplantTooth(toothNumber: string, tooth: string): string {
  const cleanTooth = tooth.trim();
  if (!cleanTooth) return parseSelectedTeeth(toothNumber).join(", ");
  const current = parseSelectedTeeth(toothNumber);
  const next = current.includes(cleanTooth)
    ? current.filter((t) => t !== cleanTooth)
    : [...current, cleanTooth];
  return sortTeethFdi(next).join(", ");
}

export function selectToothForPicker(
  toothNumber: string,
  tooth: string,
  mode: "single" | "multi"
): string {
  if (mode === "multi") {
    return toggleImplantTooth(toothNumber, tooth);
  }
  const cleanTooth = tooth.trim();
  if (!cleanTooth) {
    return parseSelectedTeeth(toothNumber)[0] || "";
  }
  return cleanTooth;
}

export function shouldClosePickerOnToothClick(mode: "single" | "multi"): boolean {
  return mode === "single";
}

export function detectDentitionType(
  toothNumber: string
): "permanent" | "temporary" {
  const first = parseSelectedTeeth(toothNumber)[0] || "";
  if (/^[5-8][1-5]$/.test(first)) {
    return "temporary";
  }
  return "permanent";
}

export function replaceEmbeddedToothNumber(
  text: string,
  oldToothNumber: string,
  newTooth: string
): string {
  const oldTeeth = parseSelectedTeeth(oldToothNumber);
  const cleanNew = newTooth.trim();
  if (
    !text ||
    oldTeeth.length !== 1 ||
    !/^\d{2}$/.test(oldTeeth[0]) ||
    !/^\d{2}$/.test(cleanNew) ||
    oldTeeth[0] === cleanNew
  ) {
    return text;
  }
  const escapedOld = oldTeeth[0];
  const pattern = new RegExp(`(?<!\\d)${escapedOld}(?!\\d)`, "g");
  return text.replace(pattern, cleanNew);
}


export function formatImplantTeethButtonLabel(toothNumber: string): {
  display: string;
  hasSelection: boolean;
  count: number;
} {
  const teeth = parseSelectedTeeth(toothNumber);
  if (teeth.length === 0) {
    return {
      display: "Choisir",
      hasSelection: false,
      count: 0,
    };
  }
  return {
    display: teeth.join(", "),
    hasSelection: true,
    count: teeth.length,
  };
}

export interface ImplantTreatmentLike {
  acte_realise?: string;
  type?: string;
  description?: string;
  motif?: string;
  isVersement?: boolean;
  toothNumber?: string[] | string;
}

const CROWN_ON_IMPLANT_PATTERN = /\b(couronnes?|bridges?)\b/;
const CROWN_EXCLUDED_PATTERN = /\b(preparation|descelle|descellement|demontage|depose)\b/;

export function hasImplantTreatment(
  treatments?: ImplantTreatmentLike[]
): boolean {
  if (!treatments || treatments.length === 0) return false;
  return treatments.some((t) => {
    if (!t || t.isVersement) return false;
    const text = [t.acte_realise, t.type, t.description]
      .filter(Boolean)
      .join(" ");
    return IMPLANT_PATTERN.test(text);
  });
}

export function hasCrownOnImplantTreatment(
  treatments?: ImplantTreatmentLike[]
): boolean {
  if (!hasImplantTreatment(treatments)) return false;
  return (treatments || []).some((t) => {
    if (!t || t.isVersement) return false;
    const norm = [t.acte_realise, t.type, t.description]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return (
      CROWN_ON_IMPLANT_PATTERN.test(norm) &&
      !CROWN_EXCLUDED_PATTERN.test(norm)
    );
  });
}

export function collectImplantTeethSet(
  treatments?: ImplantTreatmentLike[],
  extractKeys?: (t: ImplantTreatmentLike) => string[]
): Set<string> {
  const set = new Set<string>();
  if (!treatments || treatments.length === 0) return set;
  for (const t of treatments) {
    if (!hasImplantTreatment([t])) continue;
    if (extractKeys) {
      for (const k of extractKeys(t)) {
        if (k) set.add(k);
      }
    } else if (Array.isArray(t.toothNumber)) {
      for (const raw of t.toothNumber) {
        const clean = String(raw || "").trim();
        if (clean) set.add(clean);
      }
    } else if (typeof t.toothNumber === "string") {
      for (const clean of parseSelectedTeeth(t.toothNumber)) {
        set.add(clean);
      }
    }
  }
  return set;
}

export function collectCrownOnImplantTeethSet(
  treatments?: ImplantTreatmentLike[],
  extractKeys?: (t: ImplantTreatmentLike) => string[]
): Set<string> {
  const set = new Set<string>();
  if (!treatments || treatments.length === 0) return set;
  const byTooth = new Map<string, ImplantTreatmentLike[]>();
  for (const t of treatments) {
    if (!t || t.isVersement) continue;
    const keys = extractKeys
      ? extractKeys(t)
      : Array.isArray(t.toothNumber)
      ? t.toothNumber.map((raw) => String(raw || "").trim()).filter(Boolean)
      : typeof t.toothNumber === "string"
      ? parseSelectedTeeth(t.toothNumber)
      : [];
    for (const k of keys) {
      if (!k) continue;
      const list = byTooth.get(k);
      if (list) list.push(t);
      else byTooth.set(k, [t]);
    }
  }
  for (const [k, list] of byTooth.entries()) {
    if (hasCrownOnImplantTreatment(list)) {
      set.add(k);
    }
  }
  return set;
}

const NON_ODONTOGRAM_SPECIALTY_TYPES = new Set([
  "Parodontologie",
  "Prothèse",
  "Orthodontie",
  "Esthétique",
  "Autre acte général",
]);

export function shouldExcludeTreatmentFromToothDetails(
  treatment?: ImplantTreatmentLike | null
): boolean {
  if (!treatment || treatment.isVersement) return true;
  if (hasImplantTreatment([treatment])) return false;
  if (treatment.type && NON_ODONTOGRAM_SPECIALTY_TYPES.has(treatment.type)) {
    return true;
  }
  return false;
}

export type OdontogramToothClickAction =
  | { type: "open_specialty"; specialty: "Prothèse"; subType?: "Prothèse totale" | "Implant" }
  | { type: "toggle_tooth_details"; toothNum: string }
  | { type: "add_act"; toothNum: string }
  | { type: "noop" };

export function resolveOdontogramToothClickAction({
  toothNum,
  isTotalProtheseArch,
  isImplantTooth,
  hasDetailTreatments,
  isAbsent,
}: {
  toothNum: string;
  isTotalProtheseArch: boolean;
  isImplantTooth: boolean;
  hasDetailTreatments: boolean;
  isAbsent: boolean;
}): OdontogramToothClickAction {
  if (isTotalProtheseArch) {
    return { type: "open_specialty", specialty: "Prothèse", subType: "Prothèse totale" };
  }
  if (isImplantTooth) {
    return { type: "toggle_tooth_details", toothNum };
  }
  if (!hasDetailTreatments && isAbsent) {
    return { type: "noop" };
  }
  if (hasDetailTreatments) {
    return { type: "toggle_tooth_details", toothNum };
  }
  return { type: "add_act", toothNum };
}
