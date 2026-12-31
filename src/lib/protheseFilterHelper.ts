import { isProtheseClinicalTreatment } from "../logic";

export type ProtheseSubFilter =
  | "all"
  | "totale"
  | "partielle"
  | "bridge"
  | "implant";

export type ProtheseSubCategory = Exclude<ProtheseSubFilter, "all">;

export const PROTHESE_SUB_FILTER_OPTIONS: ReadonlyArray<{
  id: ProtheseSubFilter;
  label: string;
}> = [
  { id: "all", label: "Tous" },
  { id: "totale", label: "Prothèse totale" },
  { id: "partielle", label: "Prothèse partielle" },
  { id: "bridge", label: "Bridge" },
  { id: "implant", label: "Implants" },
];

export function classifyProtheseSubCategory(
  t: any
): ProtheseSubCategory | null {
  if (!t || !isProtheseClinicalTreatment(t)) return null;

  const subActs = Array.isArray(t.subSessions)
    ? t.subSessions.map((s: any) => s?.act || "").join(" ")
    : "";
  const text =
    `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""} ${subActs}`.toLowerCase();

  if (
    Boolean(t.implantologieData) ||
    text.includes("implant") ||
    text.includes("زرع")
  ) {
    return "implant";
  }

  const hasPartielleMarker =
    text.includes("partielle") ||
    text.includes("partiel") ||
    /\bpap\b/.test(text) ||
    text.includes("stellite") ||
    text.includes("valplast") ||
    text.includes("adjointe") ||
    text.includes("amovible") ||
    text.includes("طقم جزئي");

  const hasBridgeMarker =
    Boolean(t.bridgeData) ||
    text.includes("bridge") ||
    text.includes("couronne") ||
    text.includes("crown") ||
    text.includes("inlay-core") ||
    text.includes("faux moignon") ||
    text.includes("جسر") ||
    text.includes("تاج");

  if (
    Boolean(t.protheseTotaleData) ||
    text.includes("totale") ||
    text.includes("total") ||
    /\bpac\b/.test(text) ||
    text.includes("complète") ||
    text.includes("complete") ||
    text.includes("طقم كامل") ||
    (!hasPartielleMarker &&
      !hasBridgeMarker &&
      (text.includes("empreinte primaire") ||
        text.includes("empreinte secondaire") ||
        text.includes("enregistrement de l'occlusion") ||
        text.includes("choix de la teinte") ||
        text.includes("essayage esthétique") ||
        text.includes("pose et livraison") ||
        text.includes("contrôle et retouches") ||
        text.includes("rebasage") ||
        text.includes("réparation de prothèse") ||
        text.includes("reparation de prothese") ||
        text.includes("prothèse provisoire") ||
        text.includes("prothese provisoire")))
  ) {
    return "totale";
  }

  if (hasPartielleMarker || text.includes("طقم")) {
    return "partielle";
  }

  if (hasBridgeMarker || text.includes("provisoire")) {
    return "bridge";
  }

  const rawTeeth = Array.isArray(t.toothNumber)
    ? t.toothNumber.join(" ").toLowerCase()
    : String(t.toothNumber || t.tooth_number || "").toLowerCase();
  if (rawTeeth.includes("haut") || rawTeeth.includes("bas")) {
    return "totale";
  }

  return null;
}

export function matchesProtheseSubFilter(
  t: any,
  subFilter: ProtheseSubFilter
): boolean {
  if (!t || !isProtheseClinicalTreatment(t)) return false;
  if (subFilter === "all") return true;
  return classifyProtheseSubCategory(t) === subFilter;
}

export function hasPatientProtheseSubFilter(
  patient: any,
  treatments: any[],
  subFilter: ProtheseSubFilter
): boolean {
  if (!patient) return false;
  const pid = String(patient.id);
  return (treatments || []).some(
    (t) =>
      String(t?.patientId || t?.patient_id) === pid &&
      matchesProtheseSubFilter(t, subFilter)
  );
}

export function countPatientsByProtheseSubFilter(
  patients: any[],
  treatments: any[]
): Record<ProtheseSubFilter, number> {
  const counts: Record<ProtheseSubFilter, number> = {
    all: 0,
    totale: 0,
    partielle: 0,
    bridge: 0,
    implant: 0,
  };

  for (const p of patients || []) {
    const pid = String(p?.id);
    const pTreatments = (treatments || []).filter(
      (t) => String(t?.patientId || t?.patient_id) === pid
    );
    let hasAny = false;
    let hasTotale = false;
    let hasPartielle = false;
    let hasBridge = false;
    let hasImplant = false;

    for (const t of pTreatments) {
      if (!isProtheseClinicalTreatment(t)) continue;
      hasAny = true;
      const cat = classifyProtheseSubCategory(t);
      if (cat === "totale") hasTotale = true;
      else if (cat === "partielle") hasPartielle = true;
      else if (cat === "bridge") hasBridge = true;
      else if (cat === "implant") hasImplant = true;
    }

    if (hasAny) counts.all += 1;
    if (hasTotale) counts.totale += 1;
    if (hasPartielle) counts.partielle += 1;
    if (hasBridge) counts.bridge += 1;
    if (hasImplant) counts.implant += 1;
  }

  return counts;
}
