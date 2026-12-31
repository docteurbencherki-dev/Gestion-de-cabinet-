import React, { useMemo } from "react";
import { Check, CheckCircle2, ChevronRight, Eraser, Plus } from "lucide-react";
import { Patient, ToothStatus, Treatment } from "../../types";
import { isVersementTreatment } from "../../logic";
import {
  useSettings,
  normalizeAppColorTheme,
  getDossierGenderPalette,
} from "../../context/SettingsContext";
import {
  AnatomicalToothSvg,
  ToothClinicalCategoryKey,
  getAnatomicalToothTightWidth,
  hasEndoRootTreatment,
  hasMedicatedCanalsTreatment,
  hasPreparedCanalsTreatment,
  hasPulpotecTreatment,
  getCoiffagePulpaireKind,
  hasTemporaryDressingTreatment,
  hasOpenToothTreatment,
  hasAccessCavityTreatment,
  hasDefinitiveSoinTreatment,
  hasAmalgamFillingTreatment,
  hasCustomMaterialFillingTreatment,
  hasComplexCompositeTreatment,
  hasOnlayTreatment,
  hasOverlayTreatment,
  hasTenonPostTreatment,
  hasInlayCoreTreatment,
  hasCrownPreparationTreatment,
  hasProvisionalCrownTreatment,
  shouldShowProtheseCrownVisual,
  getExtractionTypeFromTreatments,
  hasImplantTreatment,
  hasCrownOnImplantTreatment,
} from "./AnatomicalToothSvg";

export type ProtheseTotaleArch = "haut" | "bas" | "haut_bas";

export function formatProtheseTotaleArchLabel(arch: ProtheseTotaleArch): string {
  if (arch === "haut") return "Haut";
  if (arch === "bas") return "Bas";
  return "Haut & Bas";
}

export function isProtheseTotaleTreatment(t: Treatment): boolean {
  if (isVersementTreatment(t)) return false;
  if (t.protheseTotaleData) return true;
  const text = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
  if (text.includes("implant") || text.includes("زرع")) return false;
  return (
    text.includes("totale") ||
    text.includes("total") ||
    text.includes("pac") ||
    text.includes("complète") ||
    text.includes("complete") ||
    text.includes("طقم كامل")
  );
}

export function isProthesePartielleTreatment(t: Treatment): boolean {
  if (isVersementTreatment(t)) return false;
  if (isProtheseTotaleTreatment(t)) return false;
  const text = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
  if (text.includes("implant") || text.includes("زرع")) return false;
  return (
    text.includes("partielle") ||
    text.includes("partiel") ||
    text.includes("pap") ||
    text.includes("stellite") ||
    text.includes("adjointe") ||
    text.includes("amovible") ||
    text.includes("rebasage") ||
    text.includes("réparation de prothèse") ||
    text.includes("reparation de prothese") ||
    text.includes("طقم")
  );
}

export function inferProtheseTotaleArch(
  patient?: Patient,
  treatments: Treatment[] = []
): ProtheseTotaleArch | null {
  const totalTreatments = treatments.filter(isProtheseTotaleTreatment);
  if (totalTreatments.length === 0) {
    return null;
  }

  const states = parsePatientToothStates(patient) as Record<string, unknown>;
  const savedArch = states?.__protheseTotaleArch;
  if (savedArch === "haut" || savedArch === "bas" || savedArch === "haut_bas") {
    return savedArch;
  }
  if (savedArch === "none") {
    return null;
  }

  let hasHaut = false;
  let hasBas = false;
  for (const t of totalTreatments) {
    const text = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
    const rawTeeth = Array.isArray(t.toothNumber)
      ? t.toothNumber.join(" ")
      : String(t.toothNumber || (t as any).tooth_number || "");
    const combined = `${text} ${rawTeeth}`.toLowerCase();
    if (
      combined.includes("haut") ||
      combined.includes("sup") ||
      combined.includes("maxill")
    ) {
      hasHaut = true;
    }
    if (
      combined.includes("bas") ||
      combined.includes("inf") ||
      combined.includes("mandib")
    ) {
      hasBas = true;
    }
  }

  if (hasHaut && hasBas) return "haut_bas";
  if (hasHaut) return "haut";
  if (hasBas) return "bas";
  return null;
}

const ADULT_TEETH = {
  upper: {
    right: ["18", "17", "16", "15", "14", "13", "12", "11"],
    left: ["21", "22", "23", "24", "25", "26", "27", "28"],
  },
  lower: {
    right: ["48", "47", "46", "45", "44", "43", "42", "41"],
    left: ["31", "32", "33", "34", "35", "36", "37", "38"],
  },
};

const ADULT_MOBILE_ROWS = [
  ["11", "12", "13", "14", "15", "16", "17", "18"],
  ["21", "22", "23", "24", "25", "26", "27", "28"],
  ["31", "32", "33", "34", "35", "36", "37", "38"],
  ["41", "42", "43", "44", "45", "46", "47", "48"],
];

function parsePatientToothStates(p?: Patient): Record<string, ToothStatus> {
  if (!p) return {};
  if (
    p.toothStates &&
    typeof p.toothStates === "object" &&
    !Array.isArray(p.toothStates)
  ) {
    return p.toothStates;
  }
  const raw = (p as any).tooth_states;
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // ignore invalid JSON
    }
  } else if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw;
  }
  return {};
}

function extractToothKeys(t: Treatment): string[] {
  const rawTeeth: string[] = [];
  if (Array.isArray(t.toothNumber)) {
    rawTeeth.push(...t.toothNumber.map(String));
  } else if (typeof t.toothNumber === "string" && (t.toothNumber as string).trim()) {
    rawTeeth.push(...(t.toothNumber as string).split(/[\s,]+/));
  }
  const tnSnake = (t as any).tooth_number;
  if (Array.isArray(tnSnake)) {
    rawTeeth.push(...tnSnake.map(String));
  } else if (typeof tnSnake === "string" && (tnSnake as string).trim()) {
    rawTeeth.push(...(tnSnake as string).split(/[\s,]+/));
  }
  return Array.from(
    new Set(rawTeeth.map((s) => String(s).trim()).filter(Boolean))
  );
}

function getClinicalCategory(t: Treatment): {
  key: ToothClinicalCategoryKey;
  borderClass: string;
  textClass: string;
} {
  const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""}`.toLowerCase();

  if (
    t.type === "Prothèse" ||
    t.type === "Bridge" ||
    typeStr.includes("proth") ||
    typeStr.includes("bridge") ||
    typeStr.includes("couronne") ||
    typeStr.includes("stellite") ||
    typeStr.includes("inlay-core") ||
    typeStr.includes("rebasage") ||
    typeStr.includes("implant")
  ) {
    return {
      key: "prothese",
      borderClass: "border-emerald-400",
      textClass: "text-emerald-700",
    };
  }

  if (
    typeStr.includes("extraction") ||
    typeStr.includes("avulsion") ||
    typeStr.includes("قلع")
  ) {
    return {
      key: "chirurgie",
      borderClass: "border-rose-400",
      textClass: "text-rose-600",
    };
  }

  if (
    t.type === "Urgence" ||
    t.type === "Visite" ||
    typeStr.includes("urgence") ||
    typeStr.includes("visite") ||
    typeStr.includes("consultation") ||
    typeStr.includes("alvéolite") ||
    typeStr.includes("alveolite")
  ) {
    return {
      key: "autre",
      borderClass: "border-blue-300/80",
      textClass: "text-slate-700",
    };
  }

  if (
    t.type === "Chirurgie" ||
    typeStr.includes("chirurgie") ||
    typeStr.includes("جراحة") ||
    typeStr.includes("alveo") ||
    typeStr.includes("alvéol") ||
    typeStr.includes("suture")
  ) {
    return {
      key: "chirurgie",
      borderClass: "border-rose-400",
      textClass: "text-rose-600",
    };
  }

  if (
    t.type === "Soin dentaire" ||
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
    typeStr.includes("pulpectomie")
  ) {
    return {
      key: "soin",
      borderClass: "border-blue-400",
      textClass: "text-blue-700",
    };
  }

  if (
    t.type === "Parodontologie" ||
    typeStr.includes("parodont") ||
    typeStr.includes("détartrage") ||
    typeStr.includes("detartrage")
  ) {
    return {
      key: "parodontologie",
      borderClass: "border-cyan-400",
      textClass: "text-cyan-700",
    };
  }

  if (
    t.type === "Orthodontie" ||
    typeStr.includes("orthodont") ||
    typeStr.includes("odf")
  ) {
    return {
      key: "odf",
      borderClass: "border-purple-400",
      textClass: "text-purple-700",
    };
  }

  return {
    key: "autre",
    borderClass: "border-blue-300/80",
    textClass: "text-slate-700",
  };
}

export type ProtheseCardKey =
  | "Prothèse totale"
  | "Prothèse partielle"
  | "Bridge"
  | "Implant";

export interface OdontogramSideCard<K extends string = string> {
  key: K;
  title: string;
  subtitle: string;
  accentClass: string;
  activeClass: string;
  iconBgClass: string;
}

export const PROTHESE_SIDE_CARDS: OdontogramSideCard<ProtheseCardKey>[] = [
  {
    key: "Prothèse totale",
    title: "Ajouter prothèse totale",
    subtitle: "Prothèse amovible complète (PAC)",
    accentClass: "border-sky-200 hover:border-sky-400 hover:bg-sky-50/70",
    activeClass: "border-sky-500 bg-sky-50/90 ring-2 ring-sky-500/20",
    iconBgClass: "bg-sky-100 text-sky-700",
  },
  {
    key: "Prothèse partielle",
    title: "Prothèse partielle",
    subtitle: "Partielle (PAP), stellite & résine",
    accentClass: "border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50/70",
    activeClass: "border-indigo-500 bg-indigo-50/90 ring-2 ring-indigo-500/20",
    iconBgClass: "bg-indigo-100 text-indigo-700",
  },
  {
    key: "Bridge",
    title: "Bridge",
    subtitle: "Bridge, couronne & inlay-core",
    accentClass: "border-violet-200 hover:border-violet-400 hover:bg-violet-50/70",
    activeClass: "border-violet-500 bg-violet-50/90 ring-2 ring-violet-500/20",
    iconBgClass: "bg-violet-100 text-violet-700",
  },
  {
    key: "Implant",
    title: "Implant",
    subtitle: "Implant & couronne sur implant",
    accentClass: "border-teal-200 hover:border-teal-400 hover:bg-teal-50/70",
    activeClass: "border-teal-500 bg-teal-50/90 ring-2 ring-teal-500/20",
    iconBgClass: "bg-teal-100 text-teal-700",
  },
];

interface ProtheseOdontogramSectionProps {
  patient?: Patient;
  allTreatments?: Treatment[];
  protheseTreatments: Treatment[];
  selectedTeeth: string[];
  onToggleTooth: (toothNum: string) => void;
  onClearTeeth: () => void;
  activeTabLabel?: string | null;
  openedSections?: string[];
  onSelectSection?: (section: any) => void;
  protheseTotaleArch?: ProtheseTotaleArch | null;
  onSelectProtheseTotaleArch?: (arch: ProtheseTotaleArch | null) => void;
  sideCards?: OdontogramSideCard<string>[];
  hintText?: string;
  sectionBgClass?: string;
  dotColorClass?: string;
}

export const ProtheseOdontogramSection: React.FC<ProtheseOdontogramSectionProps> = ({
  patient,
  allTreatments,
  protheseTreatments,
  selectedTeeth,
  onToggleTooth,
  onClearTeeth,
  activeTabLabel,
  openedSections = [],
  onSelectSection,
  protheseTotaleArch = null,
  sideCards,
  hintText = "Cliquez sur une ou plusieurs dents pour les associer à la prothèse",
  sectionBgClass,
  dotColorClass = "bg-blue-600",
}) => {
  const { receptionSettings } = useSettings();
  const resolvedColorTheme = normalizeAppColorTheme(
    receptionSettings?.interfaceConfig?.doctor?.appColorTheme
  );
  const isFemalePatient = useMemo(() => {
    const g = String(patient?.gender || "").toLowerCase();
    return (
      g.includes("woman") ||
      g.includes("femme") ||
      g.includes("female") ||
      g === "f" ||
      g === "أنثى"
    );
  }, [patient?.gender]);
  const genderPalette = getDossierGenderPalette(
    resolvedColorTheme,
    isFemalePatient
  );
  const resolvedSectionBgClass = sectionBgClass || genderPalette.odontogramCardClass;
  const effectiveSideCards = sideCards && sideCards.length > 0 ? sideCards : PROTHESE_SIDE_CARDS;
  const isCompactCards = effectiveSideCards.length >= 5;
  const toothStates = useMemo(() => parsePatientToothStates(patient), [patient]);

  const treatmentsSource = allTreatments && allTreatments.length > 0
    ? allTreatments
    : protheseTreatments;

  const treatmentsByTooth = useMemo(() => {
    const map = new Map<string, Treatment[]>();
    treatmentsSource.forEach((t) => {
      if (isVersementTreatment(t)) return;
      extractToothKeys(t).forEach((key) => {
        const list = map.get(key) || [];
        list.push(t);
        map.set(key, list);
      });
    });
    return map;
  }, [treatmentsSource]);

  const protheseTeethSet = useMemo(() => {
    const set = new Set<string>();
    protheseTreatments.forEach((t) => {
      if (isVersementTreatment(t)) return;
      extractToothKeys(t).forEach((key) => set.add(key));
    });
    return set;
  }, [protheseTreatments]);

  const teethArch = ADULT_TEETH;
  const isUpperTotalProthese =
    protheseTotaleArch === "haut" || protheseTotaleArch === "haut_bas";
  const isLowerTotalProthese =
    protheseTotaleArch === "bas" || protheseTotaleArch === "haut_bas";

  const renderToothCell = (toothNum: string) => {
    const toothTreatments = treatmentsByTooth.get(toothNum) || [];
    const hasTreatments = toothTreatments.length > 0;
    const hasProthese = protheseTeethSet.has(toothNum);
    const toothState = toothStates[toothNum];
    const isCarie = !hasTreatments && toothState === "carie";
    const isAbsent = !hasTreatments && toothState === "absent";
    const isDelabre = !hasTreatments && toothState === "delabre";
    const isSelected = selectedTeeth.includes(toothNum);

    const isImplant = hasImplantTreatment(toothTreatments);
    const isCrownOnImplant =
      isImplant && hasCrownOnImplantTreatment(toothTreatments);
    const surgeryTreatment = hasTreatments
      ? toothTreatments.find((t) => getClinicalCategory(t).key === "chirurgie")
      : undefined;
    const isExtracted = Boolean(surgeryTreatment) && !isImplant;
    const extractionType = isExtracted
      ? getExtractionTypeFromTreatments(toothTreatments)
      : null;

    const protheseTx = hasTreatments
      ? toothTreatments.find((t) => getClinicalCategory(t).key === "prothese")
      : undefined;

    const dominantCategory = hasTreatments
      ? getClinicalCategory(
          isImplant
            ? protheseTx ||
                toothTreatments.find((t) => hasImplantTreatment([t])) ||
                toothTreatments[0]
            : protheseTx || surgeryTreatment || toothTreatments[0]
        )
      : null;
    const showProtheseCrown = shouldShowProtheseCrownVisual(toothTreatments);
    const isPreparedCrown =
      !isImplant && !isExtracted && hasCrownPreparationTreatment(toothTreatments);
    const crownCategoryKey: ToothClinicalCategoryKey | null = !hasTreatments
      ? null
      : isImplant
      ? "prothese"
      : surgeryTreatment
      ? "chirurgie"
      : showProtheseCrown
      ? "prothese"
      : isPreparedCrown
      ? null
      : dominantCategory?.key === "soin"
      ? hasDefinitiveSoinTreatment(
          toothTreatments,
          (t) => getClinicalCategory(t).key === "soin"
        )
        ? "soin"
        : null
      : dominantCategory?.key === "prothese"
      ? null
      : ((dominantCategory?.key as ToothClinicalCategoryKey) || null);

    const quadrant = Math.floor(Number(toothNum) / 10);
    const isUpper =
      quadrant === 1 || quadrant === 2 || quadrant === 5 || quadrant === 6;

    const isTotalProtheseTooth =
      (isUpper && isUpperTotalProthese) || (!isUpper && isLowerTotalProthese);
    const isThirdMolar = toothNum.endsWith("8");
    const showProstheticEndCap = isTotalProtheseTooth && isThirdMolar;

    const tooltip = showProstheticEndCap
      ? undefined
      : isTotalProtheseTooth
      ? `Dent ${toothNum} • Prothèse totale (cire rose)`
      : toothTreatments
          .map((t) => t.acte_realise || t.type || t.description || t.motif || "")
          .map((s) => s.trim())
          .filter(Boolean)
          .join(" • ");

    return (
      <button
        key={`prothese-tooth-${toothNum}`}
        type="button"
        onClick={(e) => {
          if (isTotalProtheseTooth) {
            e.stopPropagation();
            onSelectSection?.("Prothèse totale");
            return;
          }
          onToggleTooth(toothNum);
        }}
        style={{ flex: `${getAnatomicalToothTightWidth(toothNum)} 1 0%` }}
        title={
          isTotalProtheseTooth
            ? "Prothèse totale — Arcade complète"
            : tooltip
            ? `Dent ${toothNum} : ${tooltip}`
            : `Sélectionner la dent ${toothNum}`
        }
        className={`group relative flex flex-col items-center justify-between py-0.5 px-0 sm:py-1 sm:px-0 rounded-xl border-0 min-w-0 h-[120px] sm:h-[138px] md:h-[148px] lg:h-[158px] xl:h-[164px] transition-all cursor-pointer select-none ${
          isTotalProtheseTooth
            ? "bg-transparent"
            : isSelected
            ? "bg-blue-50/90 ring-2 ring-inset ring-blue-600 shadow-sm z-10"
            : isAbsent
            ? "bg-slate-50/60 hover:bg-blue-50/40"
            : hasTreatments
            ? "bg-[#9ab3ee] hover:bg-[#8aa5ea]"
            : "bg-transparent hover:bg-blue-50/40"
        }`}
      >
        {isSelected && !isTotalProtheseTooth && (
          <span
            className={`pointer-events-none absolute ${
              isUpper ? "bottom-1 right-1" : "top-1 right-1"
            } w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs z-20`}
          >
            <Check size={10} className="stroke-[3]" />
          </span>
        )}

        {!isSelected && hasProthese && !isTotalProtheseTooth && (
          <span
            className={`pointer-events-none absolute ${
              isUpper ? "bottom-1 right-1" : "top-1 right-1"
            } w-2.5 h-2.5 rounded-full ${dotColorClass} ring-2 ring-white z-10`}
          />
        )}

        {isUpper && (
          isTotalProtheseTooth ? (
            <span className="h-[10px] sm:h-3 leading-none" aria-hidden="true" />
          ) : (
            <span
              className={`pointer-events-none font-mono text-[10px] sm:text-xs font-black leading-none ${
                isSelected
                  ? "text-blue-700"
                  : isAbsent
                  ? "text-slate-400"
                  : isExtracted && extractionType === "chirurgicale"
                  ? "text-[#9F1239]"
                  : hasTreatments
                  ? dominantCategory?.textClass
                  : "text-slate-700"
              }`}
            >
              {toothNum}
            </span>
          )
        )}

        <div className="pointer-events-none w-full flex-1 min-h-0 flex items-center justify-center px-0 py-0">
          {isTotalProtheseTooth ? (
            <AnatomicalToothSvg
              toothNum={toothNum}
              isSelected={false}
              prostheticGumMode={true}
              prostheticEndCap={showProstheticEndCap}
              tightViewBox={true}
              className="w-full h-full"
            />
          ) : (isImplant || isExtracted || !isAbsent) ? (
            <AnatomicalToothSvg
              toothNum={toothNum}
              isSelected={isSelected}
              isCarie={isCarie}
              isAbsent={isAbsent}
              isDelabre={isDelabre}
              hasTreatments={hasTreatments}
              isImplant={isImplant}
              isCrownOnImplant={isCrownOnImplant}
              isPreparedCrown={isPreparedCrown}
              isExtracted={isExtracted}
              extractionType={extractionType}
              isRootTreated={hasEndoRootTreatment(toothTreatments)}
              isCanalsMedicated={hasMedicatedCanalsTreatment(toothTreatments)}
              isCanalsPrepared={hasPreparedCanalsTreatment(toothTreatments)}
              isPulpotec={hasPulpotecTreatment(toothTreatments)}
              isTemporaryDressing={hasTemporaryDressingTreatment(toothTreatments)}
              isOpenTooth={hasOpenToothTreatment(toothTreatments)}
              isAccessCavity={hasAccessCavityTreatment(toothTreatments)}
              isDefinitiveFilled={hasDefinitiveSoinTreatment(
                toothTreatments,
                (t) => getClinicalCategory(t).key === "soin"
              )}
              isAmalgamFilled={hasAmalgamFillingTreatment(toothTreatments)}
              isCustomMaterialFilled={hasCustomMaterialFillingTreatment(toothTreatments)}
              isComplexComposite={hasComplexCompositeTreatment(toothTreatments)}
              isOnlay={hasOnlayTreatment(toothTreatments)}
              isOverlay={hasOverlayTreatment(toothTreatments)}
              isTenonPost={hasTenonPostTreatment(toothTreatments)}
              coiffageKind={getCoiffagePulpaireKind(toothTreatments)}
              hasCoiffagePulpaire={getCoiffagePulpaireKind(toothTreatments) !== null}
              isInlayCore={hasInlayCoreTreatment(toothTreatments)}
              isProvisionalCrown={hasProvisionalCrownTreatment(toothTreatments)}
              categoryKey={crownCategoryKey}
              tightViewBox={true}
              className="w-full h-full"
            />
          ) : (
            <span className="text-[9px] font-bold text-slate-300 uppercase">
              Abs.
            </span>
          )}
        </div>

        {!isUpper && (
          isTotalProtheseTooth ? (
            <span className="h-[10px] sm:h-3 leading-none" aria-hidden="true" />
          ) : (
            <span
              className={`pointer-events-none font-mono text-[10px] sm:text-xs font-black leading-none ${
                isSelected
                  ? "text-blue-700"
                  : isAbsent
                  ? "text-slate-400"
                  : isExtracted && extractionType === "chirurgicale"
                  ? "text-[#9F1239]"
                  : hasTreatments
                  ? dominantCategory?.textClass
                  : "text-slate-700"
              }`}
            >
              {toothNum}
            </span>
          )
        )}
      </button>
    );
  };

  return (
    <section className={`rounded-2xl border-2 ${resolvedSectionBgClass} shadow-sm p-3 sm:p-4 space-y-2.5 w-full min-w-0`}>
      {/* Barre de contrôle de l'odontogramme */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-black uppercase tracking-wider text-slate-700">
            Odontogramme{activeTabLabel ? ` • ${activeTabLabel}` : ""}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectedTeeth.length > 0 ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-bold text-blue-900 bg-white border border-blue-300 px-2.5 py-1 rounded-lg shadow-2xs">
                Dents sélectionnées :{" "}
                <span className="font-mono font-black text-blue-700">
                  {selectedTeeth.join(", ")}
                </span>
              </span>
              <button
                type="button"
                onClick={onClearTeeth}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-[11px] font-bold transition-colors cursor-pointer"
                title="Effacer la sélection des dents"
              >
                <Eraser size={12} />
                <span>Effacer</span>
              </button>
            </div>
          ) : (
            <span className="text-[11px] font-semibold text-slate-600">
              {hintText}
            </span>
          )}
        </div>
      </div>

      {/* Grille dentaire à gauche + 3 cartes d'action à droite */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px] gap-3 items-stretch w-full min-w-0">
        {/* Colonne gauche : Mâchoire supérieure & inférieure (dents rapprochées comme le dossier patient) */}
        <div className="space-y-2.5 w-full min-w-0 flex flex-col justify-center">
          {/* MÂCHOIRE SUPÉRIEURE */}
          <div
            onClick={
              isUpperTotalProthese
                ? () => onSelectSection?.("Prothèse totale")
                : undefined
            }
            title={
              isUpperTotalProthese
                ? "Prothèse totale (Haut) — Arcade complète"
                : undefined
            }
            className={`${genderPalette.odontogramArchBgClass} rounded-xl sm:rounded-3xl pt-2.5 pb-1 px-0.5 sm:py-2 sm:px-1.5 border ${
              isUpperTotalProthese
                ? "border-rose-300 ring-1 ring-rose-200/80 cursor-pointer hover:border-rose-400 hover:ring-2 hover:ring-rose-300/70 hover:bg-rose-50/25"
                : genderPalette.odontogramArchBorderClass
            } shadow-xs w-full max-w-full min-w-0 overflow-hidden transition-all`}
          >
            <div className="md:hidden space-y-2.5 w-full min-w-0">
              <div className="flex items-stretch gap-0 w-full min-w-0">
                {ADULT_MOBILE_ROWS[0].map(renderToothCell)}
              </div>
              <div className="flex items-stretch gap-0 w-full min-w-0">
                {ADULT_MOBILE_ROWS[1].map(renderToothCell)}
              </div>
            </div>

            <div className="hidden md:block w-full">
              <div
                className={`flex items-center justify-between ${
                  isUpperTotalProthese ? "gap-0" : "gap-0.5"
                } w-full`}
              >
                <div className="flex items-stretch gap-0 flex-1 min-w-0">
                  {teethArch.upper.right.map(renderToothCell)}
                </div>

                {isUpperTotalProthese ? (
                  <div className="h-[120px] sm:h-[138px] md:h-[148px] lg:h-[158px] xl:h-[164px] w-[2px] shrink-0 relative flex items-center justify-center">
                    <div className="absolute top-[20px] sm:top-[22px] left-0 right-0 h-[44%] bg-gradient-to-b from-[#d96585] via-[#ee87a3] to-[#f5a4ba] border-t border-[#c94e70]" />
                    <span className="relative z-10 w-[1px] h-24 bg-rose-400/50 rounded-full" />
                  </div>
                ) : (
                  <div className="h-32 lg:h-36 mx-0.5 w-0.5 bg-slate-300 rounded-full shrink-0 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  </div>
                )}

                <div className="flex items-stretch gap-0 flex-1 min-w-0">
                  {teethArch.upper.left.map(renderToothCell)}
                </div>
              </div>
            </div>
          </div>

          {/* MÂCHOIRE INFÉRIEURE */}
          <div
            onClick={
              isLowerTotalProthese
                ? () => onSelectSection?.("Prothèse totale")
                : undefined
            }
            title={
              isLowerTotalProthese
                ? "Prothèse totale (Bas) — Arcade complète"
                : undefined
            }
            className={`${genderPalette.odontogramArchBgClass} rounded-xl sm:rounded-3xl pt-2.5 pb-1 px-0.5 sm:py-2 sm:px-1.5 border ${
              isLowerTotalProthese
                ? "border-rose-300 ring-1 ring-rose-200/80 cursor-pointer hover:border-rose-400 hover:ring-2 hover:ring-rose-300/70 hover:bg-rose-50/25"
                : genderPalette.odontogramArchBorderClass
            } shadow-xs w-full max-w-full min-w-0 overflow-hidden transition-all`}
          >
            <div className="md:hidden space-y-2.5 w-full min-w-0">
              <div className="flex items-stretch gap-0 w-full min-w-0">
                {ADULT_MOBILE_ROWS[2].map(renderToothCell)}
              </div>
              <div className="flex items-stretch gap-0 w-full min-w-0">
                {ADULT_MOBILE_ROWS[3].map(renderToothCell)}
              </div>
            </div>

            <div className="hidden md:block w-full">
              <div
                className={`flex items-center justify-between ${
                  isLowerTotalProthese ? "gap-0" : "gap-0.5"
                } w-full`}
              >
                <div className="flex items-stretch gap-0 flex-1 min-w-0">
                  {teethArch.lower.right.map(renderToothCell)}
                </div>

                {isLowerTotalProthese ? (
                  <div className="h-[120px] sm:h-[138px] md:h-[148px] lg:h-[158px] xl:h-[164px] w-[2px] shrink-0 relative flex items-center justify-center">
                    <div className="absolute bottom-[20px] sm:bottom-[22px] left-0 right-0 h-[44%] bg-gradient-to-t from-[#d96585] via-[#ee87a3] to-[#f5a4ba] border-b border-[#c94e70]" />
                    <span className="relative z-10 w-[1px] h-24 bg-rose-400/50 rounded-full" />
                  </div>
                ) : (
                  <div className="h-32 lg:h-36 mx-0.5 w-0.5 bg-slate-300 rounded-full shrink-0 flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  </div>
                )}

                <div className="flex items-stretch gap-0 flex-1 min-w-0">
                  {teethArch.lower.left.map(renderToothCell)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Colonne droite : cases d'ajout par catégorie */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 ${
            isCompactCards ? "gap-1.5" : "gap-2"
          } w-full min-w-0`}
        >
          {effectiveSideCards.map((card) => {
            const isOpen = openedSections.includes(card.key);

            return (
              <button
                key={card.key}
                type="button"
                onClick={() => onSelectSection?.(card.key)}
                className={`group flex-1 w-full rounded-2xl border-2 bg-white ${
                  isCompactCards ? "px-3 py-2" : "px-3.5 py-2.5"
                } text-left flex items-center justify-between gap-2.5 shadow-xs transition-all cursor-pointer active:scale-[0.99] ${
                  isOpen ? card.activeClass : card.accentClass
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`${
                      isCompactCards ? "w-8 h-8" : "w-9 h-9"
                    } rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${card.iconBgClass}`}
                  >
                    {isOpen ? (
                      <CheckCircle2 size={isCompactCards ? 16 : 18} strokeWidth={2.5} />
                    ) : (
                      <Plus size={isCompactCards ? 16 : 18} strokeWidth={2.75} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-black text-slate-900 leading-snug">
                      {card.title}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 leading-snug mt-0.5 truncate">
                      {card.subtitle}
                    </div>
                  </div>
                </div>
                <ChevronRight
                  size={16}
                  className="shrink-0 text-slate-400 group-hover:text-slate-700 transition-transform group-hover:translate-x-0.5"
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ProtheseOdontogramSection;

