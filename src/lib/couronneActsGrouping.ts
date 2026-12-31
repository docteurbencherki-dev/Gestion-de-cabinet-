import { isCoiffageActName, type ClinicalAct } from "./quickActsConfig";

function normalizeCrownCompareText(value: string): string {
  return (value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function isCouronneProvisoireActName(name: string): boolean {
  const norm = normalizeCrownCompareText(name);
  return norm.includes("couronne") && norm.includes("provisoire");
}

export const AUTRE_COURONNE_PREFIX = "Couronne : ";

export function isCustomDefinitiveCrownActName(name: string): boolean {
  const trimmed = (name || "").trim();
  const norm = normalizeCrownCompareText(trimmed);
  if (!norm) return false;
  if (
    norm.includes("provisoire") ||
    norm.includes("rescellement") ||
    norm.includes("recellement") ||
    norm.includes("descelle") ||
    norm.includes("depose") ||
    norm.includes("inlay-core") ||
    norm.includes("inlay core") ||
    norm.includes("faux moignon")
  ) {
    return false;
  }
  return (
    /^couronne\s*:\s*/.test(norm) ||
    /^autre\s+couronne\b/.test(norm) ||
    /^couronne\s*\([^)]+\)/.test(norm)
  );
}

export function formatCustomDefinitiveCrownActName(customLabel: string): string {
  const clean = (customLabel || "").trim();
  if (!clean) return "";
  if (/^couronne\s*:/i.test(clean)) return clean;
  return `${AUTRE_COURONNE_PREFIX}${clean}`;
}

export function extractCustomDefinitiveCrownLabel(actName: string): string {
  const trimmed = (actName || "").trim();
  const colonMatch = trimmed.match(/^couronne\s*:\s*(.+)$/i);
  if (colonMatch) return colonMatch[1].trim();
  const parenMatch = trimmed.match(/^couronne\s*\((.+)\)$/i);
  if (parenMatch) return parenMatch[1].trim();
  const autreMatch = trimmed.match(/^autre\s+couronne\s*[:\-–]?\s*(.*)$/i);
  if (autreMatch) return autreMatch[1].trim();
  return "";
}

export function isPreparationEmpreinteActName(name: string): boolean {
  const norm = normalizeCrownCompareText(name);
  return norm.includes("preparation") && norm.includes("empreinte");
}

export function isDefinitiveCrownActName(name: string): boolean {
  const norm = normalizeCrownCompareText(name);
  if (!norm) return false;
  if (
    norm.includes("provisoire") ||
    norm.includes("rescellement") ||
    norm.includes("recellement") ||
    norm.includes("descelle") ||
    norm.includes("depose") ||
    norm.includes("preparation") ||
    norm.includes("empreinte") ||
    norm.includes("inlay-core") ||
    norm.includes("inlay core") ||
    norm.includes("faux moignon") ||
    norm.includes("faux-moignon")
  ) {
    return false;
  }
  return (
    norm.includes("couronne") ||
    norm.includes("ceramo-metallique") ||
    norm.includes("ceramo metallique") ||
    norm.includes("zircone") ||
    norm.includes("e-max") ||
    norm.includes("emax") ||
    norm.includes("ceramique")
  );
}

export type CouronneDisplayEntry =
  | { kind: "act"; act: ClinicalAct }
  | {
      kind: "definitive_group";
      label: string;
      acts: ClinicalAct[];
    };

export function partitionCouronneActs(acts: ClinicalAct[]): {
  directActs: ClinicalAct[];
  definitiveCrownActs: ClinicalAct[];
} {
  const definitiveCrownActs: ClinicalAct[] = [];
  const prepActs: ClinicalAct[] = [];
  const provisoireActs: ClinicalAct[] = [];
  const otherDirectActs: ClinicalAct[] = [];

  for (const act of acts) {
    if (isDefinitiveCrownActName(act.name)) {
      definitiveCrownActs.push(act);
    } else if (isPreparationEmpreinteActName(act.name)) {
      prepActs.push(act);
    } else if (isCouronneProvisoireActName(act.name)) {
      provisoireActs.push(act);
    } else {
      otherDirectActs.push(act);
    }
  }

  return {
    directActs: [...prepActs, ...provisoireActs, ...otherDirectActs],
    definitiveCrownActs,
  };
}

export function buildCouronneDisplayEntries(
  acts: ClinicalAct[],
  isSearching = false
): CouronneDisplayEntry[] {
  if (isSearching) {
    return acts.map((act) => ({ kind: "act", act }));
  }

  const { directActs, definitiveCrownActs } = partitionCouronneActs(acts);
  if (definitiveCrownActs.length === 0) {
    return directActs.map((act) => ({ kind: "act", act }));
  }

  const entries: CouronneDisplayEntry[] = [];
  let insertedGroup = false;

  for (const act of directActs) {
    const isPrepOrProvisoire =
      isPreparationEmpreinteActName(act.name) ||
      isCouronneProvisoireActName(act.name);
    if (!isPrepOrProvisoire && !insertedGroup) {
      entries.push({
        kind: "definitive_group",
        label: "Pose couronne définitive",
        acts: definitiveCrownActs,
      });
      insertedGroup = true;
    }
    entries.push({ kind: "act", act });
  }

  if (!insertedGroup) {
    entries.push({
      kind: "definitive_group",
      label: "Pose couronne définitive",
      acts: definitiveCrownActs,
    });
  }

  return entries;
}

export function isSingleToothCrownActName(name: string): boolean {
  return isDefinitiveCrownActName(name) || isCouronneProvisoireActName(name);
}

export function applyExclusiveCrownSelection(
  selectedActNames: string[],
  clickedActName: string
): string[] {
  const kept = selectedActNames.filter((n) => !isSingleToothCrownActName(n));
  return [...kept, clickedActName];
}

export function isTenonActName(name: string): boolean {
  const norm = normalizeCrownCompareText(name);
  return norm.includes("tenon");
}

export function applyExclusiveTenonSelection(
  selectedActNames: string[],
  clickedActName: string
): string[] {
  const kept = selectedActNames.filter((n) => !isTenonActName(n));
  return [...kept, clickedActName];
}

export function applyExclusiveCoiffageSelection(
  selectedActNames: string[],
  clickedActName: string
): string[] {
  const kept = selectedActNames.filter((n) => !isCoiffageActName(n));
  return [...kept, clickedActName];
}

export function isMedicationCanalaireActName(name: string): boolean {
  if (isCoiffageActName(name)) return false;
  const norm = normalizeCrownCompareText(name);
  return (
    (norm.includes("medication") && (norm.includes("canalaire") || norm.includes("canau"))) ||
    norm.includes("hydroxyde de calcium")
  );
}

export function isEndoCanalStageActName(name: string): boolean {
  const norm = normalizeCrownCompareText(name);
  return (
    (norm.includes("alesage") && norm.includes("canau")) ||
    (norm.includes("obturation") && norm.includes("canalaire") && !norm.includes("desobturation")) ||
    isMedicationCanalaireActName(name)
  );
}

export function applyExclusiveEndoCanalStageSelection(
  selectedActNames: string[],
  clickedActName: string
): string[] {
  const normClicked = normalizeCrownCompareText(clickedActName);
  const clickedIsAlesage = normClicked.includes("alesage") && normClicked.includes("canau");
  const clickedIsMedication = isMedicationCanalaireActName(clickedActName);
  const clickedIsObturation =
    normClicked.includes("obturation") &&
    normClicked.includes("canalaire") &&
    !normClicked.includes("desobturation");

  const kept = selectedActNames.filter((n) => {
    const norm = normalizeCrownCompareText(n);
    const isAlesage = norm.includes("alesage") && norm.includes("canau");
    const isMed = isMedicationCanalaireActName(n);
    const isObt =
      norm.includes("obturation") &&
      norm.includes("canalaire") &&
      !norm.includes("desobturation");
    if (clickedIsObturation) {
      return !isAlesage && !isMed && !isObt;
    }
    if (clickedIsMedication) {
      return !isObt && !isMed;
    }
    if (clickedIsAlesage) {
      return !isObt && !isAlesage;
    }
    return !isEndoCanalStageActName(n);
  });
  return [...kept, clickedActName];
}

export function parseJoinedClinicalActs(
  raw: string,
  knownActNames: string[]
): string[] {
  const trimmed = (raw || "").trim();
  if (!trimmed) return [];

  const knownMap = new Map<string, string>();
  for (const name of knownActNames) {
    const clean = (name || "").trim();
    if (clean && !knownMap.has(clean.toLowerCase())) {
      knownMap.set(clean.toLowerCase(), clean);
    }
  }

  const exact = knownMap.get(trimmed.toLowerCase());
  if (exact) return [exact];

  if (!trimmed.includes(" + ")) return [trimmed];

  const parts = trimmed
    .split(" + ")
    .map((p) => p.trim())
    .filter(Boolean);
  const result: string[] = [];
  let i = 0;
  while (i < parts.length) {
    let matchedLen = 0;
    let matchedCanonical: string | null = null;
    for (let end = parts.length; end > i; end--) {
      const candidate = parts.slice(i, end).join(" + ");
      const found = knownMap.get(candidate.toLowerCase());
      if (found) {
        matchedLen = end - i;
        matchedCanonical = found;
        break;
      }
    }
    if (matchedCanonical && matchedLen > 0) {
      result.push(matchedCanonical);
      i += matchedLen;
    } else {
      result.push(parts[i]);
      i += 1;
    }
  }
  return result;
}

export function isOnlayActName(name: string): boolean {
  const norm = normalizeCrownCompareText(name);
  if (!norm || norm.includes("inlay-core") || norm.includes("inlay core") || norm.includes("faux moignon")) {
    return false;
  }
  return /\bonlay\b/.test(norm);
}

export function isOverlayActName(name: string): boolean {
  const norm = normalizeCrownCompareText(name);
  return Boolean(norm && /\boverlay\b/.test(norm));
}

export function isOnlayOrOverlayActName(name: string): boolean {
  return isOnlayActName(name) || isOverlayActName(name);
}

export function applyExclusiveOnlayOverlaySelection(
  selectedActNames: string[],
  clickedActName: string
): string[] {
  const kept = selectedActNames.filter((n) => !isOnlayOrOverlayActName(n));
  return [...kept, clickedActName];
}

export type ReconstructionDisplayEntry =
  | { kind: "act"; act: ClinicalAct }
  | {
      kind: "onlay_overlay_group";
      label: string;
      acts: ClinicalAct[];
    };

export function buildReconstructionDisplayEntries(
  acts: ClinicalAct[],
  isSearching = false
): ReconstructionDisplayEntry[] {
  if (isSearching) {
    return acts.map((act) => ({ kind: "act", act }));
  }

  const directActs: ClinicalAct[] = [];
  const onlayOverlayActs: ClinicalAct[] = [];

  for (const act of acts) {
    if (isOnlayOrOverlayActName(act.name)) {
      onlayOverlayActs.push(act);
    } else {
      directActs.push(act);
    }
  }

  onlayOverlayActs.sort((a, b) => {
    const aRank = isOnlayActName(a.name) ? 0 : 1;
    const bRank = isOnlayActName(b.name) ? 0 : 1;
    return aRank - bRank;
  });

  const entries: ReconstructionDisplayEntry[] = directActs.map((act) => ({
    kind: "act",
    act,
  }));

  if (onlayOverlayActs.length > 0) {
    entries.push({
      kind: "onlay_overlay_group",
      label: "Onlay / Overlay",
      acts: onlayOverlayActs,
    });
  }

  return entries;
}
