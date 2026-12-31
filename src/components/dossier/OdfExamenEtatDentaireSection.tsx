import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Ban,
  Check,
  ChevronDown,
  ChevronUp,
  Eraser,
  Search,
  Stethoscope,
  X,
} from "lucide-react";
import {
  ODFExamenEtatDentaire,
  ODFToothAnomalyType,
  ODFToothExtractionDemand,
  ODFToothSoinDemand,
  Patient,
  ToothStatus,
  Treatment,
} from "../../types";
import {
  AnatomicalToothSvg,
  ToothClinicalCategoryKey,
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
  hasProvisionalCrownTreatment,
  shouldShowProtheseCrownVisual,
  getExtractionTypeFromTreatments,
  hasImplantTreatment,
  hasCrownOnImplantTreatment,
  collectCrownOnImplantTeethSet,
} from "./AnatomicalToothSvg";
import { isVersementTreatment } from "../../logic";
import { getOdfTerm } from "../../lib/translations";
import { useOdfTheme } from "../../context/SettingsContext";

export const DEFAULT_EXAMEN_ETAT_DENTAIRE: ODFExamenEtatDentaire = {
  demandesExo: {},
  demandesSoins: {},
  anomalies: {},
  demandeDetartrage: "",
  observations: "",
};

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

const CHILD_TEETH = {
  upper: {
    right: ["55", "54", "53", "52", "51"],
    left: ["61", "62", "63", "64", "65"],
  },
  lower: {
    right: ["85", "84", "83", "82", "81"],
    left: ["71", "72", "73", "74", "75"],
  },
};

const ADULT_MOBILE_ROWS = [
  ["11", "12", "13", "14", "15", "16", "17", "18"],
  ["21", "22", "23", "24", "25", "26", "27", "28"],
  ["31", "32", "33", "34", "35", "36", "37", "38"],
  ["41", "42", "43", "44", "45", "46", "47", "48"],
];

const CHILD_MOBILE_ROWS = [
  ["51", "52", "53", "54", "55"],
  ["61", "62", "63", "64", "65"],
  ["71", "72", "73", "74", "75"],
  ["81", "82", "83", "84", "85"],
];

const ANOMALY_OPTIONS: ODFToothAnomalyType[] = [
  "Avulsion ancienne",
  "Dent incluse",
  "Agénésie",
  "Dent ectopique",
  "Dent en évolution",
  "Dent soignée",
  "Dent couronnée",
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
  const typeStr = `${t.type || ""} ${t.acte_realise || ""}`.toLowerCase();

  if (
    t.type === "Chirurgie" ||
    typeStr.includes("chirurgie") ||
    typeStr.includes("extraction") ||
    typeStr.includes("جراحة") ||
    typeStr.includes("قلع") ||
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
    typeStr.includes("pulpectomie") ||
    typeStr.includes("علاج") ||
    typeStr.includes("عصب")
  ) {
    return {
      key: "soin",
      borderClass: "border-blue-400",
      textClass: "text-blue-600",
    };
  }

  if (
    typeStr.includes("proth") ||
    typeStr.includes("couronne") ||
    typeStr.includes("bridge") ||
    typeStr.includes("inlay") ||
    typeStr.includes("onlay") ||
    typeStr.includes("طقم") ||
    typeStr.includes("تاج") ||
    typeStr.includes("جسر")
  ) {
    return {
      key: "prothese",
      borderClass: "border-emerald-400",
      textClass: "text-emerald-600",
    };
  }

  if (
    typeStr.includes("détartrage") ||
    typeStr.includes("detartrage") ||
    typeStr.includes("parodont") ||
    typeStr.includes("تنظيف")
  ) {
    return {
      key: "parodontologie",
      borderClass: "border-cyan-400",
      textClass: "text-cyan-600",
    };
  }

  if (
    typeStr.includes("odf") ||
    typeStr.includes("orthodontie") ||
    typeStr.includes("تقويم")
  ) {
    return {
      key: "odf",
      borderClass: "border-purple-400",
      textClass: "text-purple-600",
    };
  }

  return {
    key: "autre",
    borderClass: "border-amber-400",
    textClass: "text-amber-600",
  };
}

function getAnomalyDisplayLabel(
  anomaly: ODFToothAnomalyType,
  lang: "fr" | "ar" | "en" = "fr"
): string {
  if (anomaly === "Avulsion ancienne" && lang === "fr") {
    return "Extraction déjà faite";
  }
  return getOdfTerm(anomaly, lang);
}

function getAnomalyShortBadge(
  anomaly: ODFToothAnomalyType,
  lang: "fr" | "ar" | "en" = "fr"
): string {
  switch (anomaly) {
    case "Avulsion ancienne":
      return lang === "ar" ? "قلع قديم" : lang === "en" ? "Ext." : "Déjà extraite";
    case "Dent incluse":
      return lang === "ar" ? "منطمرة" : lang === "en" ? "Imp." : "Incluse";
    case "Agénésie":
      return lang === "ar" ? "انعدام" : lang === "en" ? "Agenesis" : "Agénésie";
    case "Dent ectopique":
      return lang === "ar" ? "منتبذة" : lang === "en" ? "Ect." : "Ectop.";
    case "Dent en évolution":
      return lang === "ar" ? "بزوغ" : lang === "en" ? "Erupt." : "Évol.";
    case "Dent soignée":
      return "Soignée";
    case "Dent couronnée":
      return "Couronnée";
    default:
      return getOdfTerm(anomaly, lang);
  }
}

export interface OdfExamenEtatDentaireSectionProps {
  patient?: Patient;
  allTreatments?: Treatment[];
  value?: ODFExamenEtatDentaire;
  onChange: (next: ODFExamenEtatDentaire) => void;
  defaultOpen?: boolean;
  startCollapsed?: boolean;
  lang?: string;
  sectionBorderClassName?: string;
  headerBgClassName?: string;
  headerBorderClassName?: string;
  titleOverride?: string;
}

export const OdfExamenEtatDentaireSection: React.FC<
  OdfExamenEtatDentaireSectionProps
> = ({
  patient,
  allTreatments = [],
  value,
  onChange,
  defaultOpen = false,
  startCollapsed = false,
  lang = "fr",
  sectionBorderClassName,
  headerBgClassName,
  headerBorderClassName,
  titleOverride,
}) => {
  const odfTheme = useOdfTheme();
  const resolvedSectionBorder =
    sectionBorderClassName ?? `border ${odfTheme.cardBorder}`;
  const resolvedHeaderBg = headerBgClassName ?? odfTheme.cardHeaderBg;
  const resolvedHeaderBorder =
    headerBorderClassName ?? `border-b ${odfTheme.headerDividerBorder}`;
  const l: "fr" | "ar" | "en" =
    lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const data: ODFExamenEtatDentaire = {
    demandesExo: value?.demandesExo || {},
    demandesSoins: value?.demandesSoins || {},
    anomalies: value?.anomalies || {},
    demandeDetartrage: value?.demandeDetartrage || "",
    observations: value?.observations || "",
  };

  const hasModifications =
    Object.keys(data.demandesExo).length > 0 ||
    Object.keys(data.demandesSoins).length > 0 ||
    Object.keys(data.anomalies).length > 0 ||
    Boolean(data.demandeDetartrage?.trim()) ||
    Boolean(data.observations?.trim());

  const [isOpen, setIsOpen] = useState<boolean>(
    startCollapsed ? false : defaultOpen || hasModifications
  );
  const [dentitionType, setDentitionType] = useState<"adult" | "child">(
    "adult"
  );

  const [toothMenu, setToothMenu] = useState<{
    toothNum: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    setIsOpen(startCollapsed ? false : defaultOpen || hasModifications);
  }, [patient?.id, defaultOpen, startCollapsed]);

  useEffect(() => {
    if (!startCollapsed && hasModifications) {
      setIsOpen(true);
    }
  }, [hasModifications, startCollapsed]);

  useEffect(() => {
    if (!toothMenu) return;
    const handleClose = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-odf-tooth-menu]")) return;
      setToothMenu(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setToothMenu(null);
    };
    document.addEventListener("mousedown", handleClose);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClose);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [toothMenu]);

  const toothStates = useMemo(
    () => parsePatientToothStates(patient),
    [patient]
  );

  const treatmentsByTooth = useMemo(() => {
    const map = new Map<string, Treatment[]>();
    allTreatments.forEach((t) => {
      if (isVersementTreatment(t)) return;
      if (
        !hasImplantTreatment([t]) &&
        (t.type === "Parodontologie" ||
          t.type === "Prothèse" ||
          t.type === "Orthodontie" ||
          t.type === "Esthétique" ||
          t.type === "Autre acte général")
      ) {
        return;
      }
      extractToothKeys(t).forEach((tooth) => {
        const list = map.get(tooth) || [];
        if (!list.some((ex) => String(ex.id) === String(t.id))) {
          list.push(t);
        }
        map.set(tooth, list);
      });
    });
    return map;
  }, [allTreatments]);

  const crownOnImplantTeethSet = useMemo(
    () => collectCrownOnImplantTeethSet(allTreatments, extractToothKeys),
    [allTreatments]
  );

  const updateData = (patch: Partial<ODFExamenEtatDentaire>) => {
    onChange({
      ...data,
      ...patch,
    });
  };

  const toggleToothExo = (
    toothNum: string,
    demandType: ODFToothExtractionDemand
  ) => {
    const nextExo = { ...data.demandesExo };
    const nextSoins = { ...data.demandesSoins };
    const nextAnomalies = { ...data.anomalies };
    if (nextExo[toothNum] === demandType) {
      delete nextExo[toothNum];
    } else {
      nextExo[toothNum] = demandType;
      delete nextSoins[toothNum];
      delete nextAnomalies[toothNum];
    }
    updateData({
      demandesExo: nextExo,
      demandesSoins: nextSoins,
      anomalies: nextAnomalies,
    });
  };

  const toggleToothSoin = (
    toothNum: string,
    demandType: ODFToothSoinDemand
  ) => {
    const nextExo = { ...data.demandesExo };
    const nextSoins = { ...data.demandesSoins };
    const nextAnomalies = { ...data.anomalies };
    if (nextSoins[toothNum] === demandType) {
      delete nextSoins[toothNum];
    } else {
      nextSoins[toothNum] = demandType;
      delete nextExo[toothNum];
      delete nextAnomalies[toothNum];
    }
    updateData({
      demandesExo: nextExo,
      demandesSoins: nextSoins,
      anomalies: nextAnomalies,
    });
  };

  const toggleToothAnomaly = (
    toothNum: string,
    anomalyType: ODFToothAnomalyType
  ) => {
    const nextExo = { ...data.demandesExo };
    const nextSoins = { ...data.demandesSoins };
    const nextAnomalies = { ...data.anomalies };
    if (nextAnomalies[toothNum] === anomalyType) {
      delete nextAnomalies[toothNum];
    } else {
      nextAnomalies[toothNum] = anomalyType;
      delete nextExo[toothNum];
      delete nextSoins[toothNum];
    }
    updateData({
      demandesExo: nextExo,
      demandesSoins: nextSoins,
      anomalies: nextAnomalies,
    });
  };

  const clearToothMarkings = (toothNum: string) => {
    const nextExo = { ...data.demandesExo };
    const nextSoins = { ...data.demandesSoins };
    const nextAnomalies = { ...data.anomalies };
    delete nextExo[toothNum];
    delete nextSoins[toothNum];
    delete nextAnomalies[toothNum];
    updateData({
      demandesExo: nextExo,
      demandesSoins: nextSoins,
      anomalies: nextAnomalies,
    });
  };

  const handleToothClick = (
    e: React.MouseEvent<HTMLButtonElement>,
    toothNum: string
  ) => {
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    const menuWidth = 340;
    const estimatedHeight = 450;
    const gap = 10;
    const margin = 12;

    const spaceRight = window.innerWidth - rect.right - margin;
    const spaceLeft = rect.left - margin;

    let x: number;
    if (spaceRight >= menuWidth + gap) {
      x = rect.right + gap;
    } else if (spaceLeft >= menuWidth + gap) {
      x = rect.left - menuWidth - gap;
    } else if (spaceRight >= spaceLeft) {
      x = Math.max(margin, window.innerWidth - menuWidth - margin);
    } else {
      x = margin;
    }

    const maxTop = Math.max(margin, window.innerHeight - estimatedHeight - margin);
    const centeredTop = rect.top + rect.height / 2 - estimatedHeight / 2;
    const y = Math.min(Math.max(margin, centeredTop), maxTop);

    setToothMenu({ toothNum, x, y });
  };

  const anomaliesList = useMemo(
    () =>
      Object.entries(data.anomalies).sort((a, b) => Number(a[0]) - Number(b[0])),
    [data.anomalies]
  );

  const delabreExoList = useMemo(
    () =>
      Object.entries(data.demandesExo)
        .filter(([, kind]) => kind === "delabre")
        .map(([t]) => t)
        .sort((a, b) => Number(a) - Number(b)),
    [data.demandesExo]
  );

  const orthoExoList = useMemo(
    () =>
      Object.entries(data.demandesExo)
        .filter(([, kind]) => kind === "ortho")
        .map(([t]) => t)
        .sort((a, b) => Number(a) - Number(b)),
    [data.demandesExo]
  );

  const aSoignerList = useMemo(
    () =>
      Object.entries(data.demandesSoins)
        .filter(([, kind]) => kind === "soigner")
        .map(([t]) => t)
        .sort((a, b) => Number(a) - Number(b)),
    [data.demandesSoins]
  );

  const totalModificationsCount =
    anomaliesList.length +
    delabreExoList.length +
    orthoExoList.length +
    aSoignerList.length;

  const teethArch = dentitionType === "adult" ? ADULT_TEETH : CHILD_TEETH;

  const renderToothCell = (toothNum: string) => {
    const toothTreatments = treatmentsByTooth.get(toothNum) || [];
    const soinTreatments = toothTreatments.filter(
      (t) => getClinicalCategory(t).key === "soin"
    );
    const hasTreatments = toothTreatments.length > 0;
    const hasSoinTreatment = soinTreatments.length > 0;
    const toothState = toothStates[toothNum];
    const isToothTermine = hasSoinTreatment && toothState === "termine";
    const isCarie = !hasTreatments && toothState === "carie";
    const isAbsentInMain = !hasTreatments && toothState === "absent";
    const isDelabre = !hasTreatments && toothState === "delabre";

    const isImplant = hasImplantTreatment(toothTreatments);
    const isCrownOnImplant =
      isImplant &&
      (hasCrownOnImplantTreatment(toothTreatments) ||
        crownOnImplantTeethSet.has(toothNum));
    const surgeryTreatment = hasTreatments
      ? toothTreatments.find(
          (t) => getClinicalCategory(t).key === "chirurgie"
        )
      : undefined;
    const isExtracted = Boolean(surgeryTreatment) && !isImplant;
    const protheseTreatment = hasTreatments
      ? toothTreatments.find(
          (t) => getClinicalCategory(t).key === "prothese"
        )
      : undefined;
    const dominantCategory = hasTreatments
      ? getClinicalCategory(
          isImplant
            ? protheseTreatment ||
                toothTreatments.find((t) => hasImplantTreatment([t])) ||
                toothTreatments[0]
            : surgeryTreatment || protheseTreatment || toothTreatments[0]
        )
      : null;
    const crownCategoryKey: ToothClinicalCategoryKey | null = !hasTreatments
      ? null
      : isImplant
      ? "prothese"
      : surgeryTreatment
      ? "chirurgie"
      : shouldShowProtheseCrownVisual(toothTreatments)
      ? "prothese"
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

    const exoMark = data.demandesExo[toothNum];
    const soinMark = data.demandesSoins[toothNum];
    const anomalyMark = data.anomalies[toothNum];

    const isMissingVisual =
      !isImplant &&
      (isAbsentInMain ||
        (isExtracted && !exoMark) ||
        anomalyMark === "Avulsion ancienne" ||
        anomalyMark === "Agénésie");

    const isMenuOpen = toothMenu?.toothNum === toothNum;

    const quadrant = Math.floor(Number(toothNum) / 10);
    const isUpper =
      quadrant === 1 || quadrant === 2 || quadrant === 5 || quadrant === 6;

    let cardClasses =
      "border-slate-300/70 bg-white/55 hover:border-blue-300 hover:bg-white/75";
    if (isMenuOpen) {
      cardClasses =
        "border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/60 shadow-md z-10";
    } else if (exoMark) {
      cardClasses =
        "border-rose-400 bg-rose-50/60 hover:bg-rose-50 ring-1 ring-rose-300 shadow-xs";
    } else if (soinMark === "soigner") {
      cardClasses =
        "border-amber-400 bg-amber-50/60 hover:bg-amber-50 ring-1 ring-amber-300 shadow-xs";
    } else if (soinMark === "refaire") {
      cardClasses =
        "border-indigo-400 bg-indigo-50/60 hover:bg-indigo-50 ring-1 ring-indigo-300 shadow-xs";
    } else if (anomalyMark) {
      cardClasses =
        anomalyMark === "Avulsion ancienne" || anomalyMark === "Agénésie"
          ? "border-dashed border-rose-300/80 bg-rose-50/25 hover:bg-rose-50/50"
          : anomalyMark === "Dent soignée"
          ? "border-blue-400 bg-blue-50/35 hover:bg-blue-50/65 shadow-xs"
          : anomalyMark === "Dent couronnée"
          ? "border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50/70 shadow-xs"
          : "border-emerald-400 bg-emerald-50/40 hover:bg-emerald-50/70 shadow-xs";
    } else if (isExtracted) {
      cardClasses =
        "border-dashed border-rose-300/80 bg-rose-50/25 hover:bg-rose-50/50";
    } else if (isAbsentInMain) {
      cardClasses =
        "border-transparent bg-transparent hover:border-dashed hover:border-slate-300 hover:bg-slate-50/50";
    } else if (hasTreatments && dominantCategory) {
      cardClasses = `${dominantCategory.borderClass} bg-white/60 hover:bg-white/80 shadow-xs`;
    } else if (isToothTermine) {
      cardClasses =
        "border-blue-400 bg-blue-50/30 hover:bg-blue-50/60 shadow-xs";
    }

    const hasVisibleAnomalyBadge = Boolean(
      anomalyMark &&
        !isMissingVisual &&
        anomalyMark !== "Dent soignée" &&
        anomalyMark !== "Dent couronnée"
    );

    const statusBadges =
      exoMark || soinMark || hasVisibleAnomalyBadge ? (
        <div
          className={`pointer-events-none w-full flex flex-col items-center gap-0.5 px-0.5 shrink-0 ${
            isUpper ? "mb-0.5" : "mt-0.5"
          }`}
        >
          {exoMark && (
            <span className="inline-flex flex-wrap items-center justify-center gap-x-0.5 w-full px-0.5 py-0.5 rounded-md bg-rose-600 text-white text-[6.5px] sm:text-[7.5px] lg:text-[8.5px] xl:text-[9.5px] font-extrabold tracking-tight leading-[1.1] text-center shadow-2xs">
              {exoMark === "delabre" ? (
                <span className="flex flex-col items-center leading-[1.08]">
                  <span className="whitespace-nowrap">
                    {l === "ar" ? "للقلع" : l === "en" ? "Extract" : "À extraire"}
                  </span>
                  <span className="whitespace-nowrap">Délabré</span>
                </span>
              ) : (
                <>
                  <span className="whitespace-nowrap">
                    {l === "ar" ? "قلع" : l === "en" ? "Extract" : "À extraire"}
                  </span>
                  <span className="whitespace-nowrap">
                    {l === "ar" ? "تقويم" : "ODF"}
                  </span>
                </>
              )}
            </span>
          )}

          {!exoMark && soinMark && (
            <span
              className={`w-full px-0.5 py-0.5 rounded-md text-[6.5px] sm:text-[7.5px] lg:text-[8.5px] xl:text-[9.5px] font-extrabold tracking-tight leading-[1.1] text-center shadow-2xs whitespace-nowrap ${
                soinMark === "soigner"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-indigo-600 text-white"
              }`}
            >
              {soinMark === "soigner"
                ? l === "ar"
                  ? "للعلاج"
                  : l === "en"
                  ? "To treat"
                  : "À soigner"
                : l === "ar"
                ? "إعادة"
                : l === "en"
                ? "Redo"
                : "À refaire"}
            </span>
          )}

          {hasVisibleAnomalyBadge && anomalyMark && (
            <span className="w-full px-0.5 py-0.5 rounded-md bg-emerald-600 text-white text-[6.5px] sm:text-[7.5px] lg:text-[8.5px] font-extrabold tracking-tight leading-[1.1] text-center whitespace-nowrap">
              {getAnomalyShortBadge(anomalyMark, l)}
            </span>
          )}
        </div>
      ) : null;

    return (
      <button
        key={`odf-tooth-${toothNum}`}
        type="button"
        onClick={(e) => handleToothClick(e, toothNum)}
        className={`group relative flex flex-col items-center justify-between py-1 px-0.5 sm:py-2 sm:px-0.5 rounded-lg sm:rounded-2xl border sm:border-2 transition-all cursor-pointer w-full min-w-0 h-[104px] sm:h-[130px] lg:h-[144px] select-none ${cardClasses}`}
        title={`${l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"} #${toothNum}${
          anomalyMark ? ` • ${getAnomalyDisplayLabel(anomalyMark, l)}` : ""
        }${
          exoMark
            ? ` • ${
                exoMark === "delabre"
                  ? l === "ar"
                    ? "متهدم للقلع"
                    : l === "en"
                    ? "Decayed for extraction"
                    : "Délabré à extraire"
                  : l === "ar"
                  ? "قلع لأسباب تقويمية"
                  : l === "en"
                  ? "Extract for ortho reason"
                  : "À extraire pour raison ortho"
              }`
            : ""
        }${
          soinMark
            ? ` • ${
                soinMark === "soigner"
                  ? l === "ar"
                    ? "للعلاج"
                    : l === "en"
                    ? "Needs treatment"
                    : "À soigner"
                  : l === "ar"
                  ? "إعادة العلاج"
                  : l === "en"
                  ? "Redo treatment"
                  : "À refaire traitement"
              }`
            : ""
        }`}
      >
        {isUpper && (
          <span
            className={`pointer-events-none font-mono text-[10.5px] sm:text-xs lg:text-sm font-black leading-none shrink-0 ${
              isMenuOpen
                ? "text-blue-700"
                : exoMark
                ? "text-rose-700"
                : isMissingVisual
                ? "text-slate-400"
                : hasTreatments && dominantCategory
                ? dominantCategory.textClass
                : anomalyMark === "Dent soignée"
                ? "text-blue-600"
                : anomalyMark === "Dent couronnée"
                ? "text-emerald-600"
                : "text-slate-700"
            }`}
          >
            {toothNum}
          </span>
        )}

        {!isUpper && statusBadges}

        <div className="pointer-events-none w-full flex-1 min-h-0 flex items-center justify-center px-0.5 py-0.5">
          {!isMissingVisual ? (
            <AnatomicalToothSvg
              toothNum={toothNum}
              isSelected={isMenuOpen}
              isCarie={isCarie || soinMark === "soigner"}
              isAbsent={false}
              isDelabre={isDelabre || exoMark === "delabre"}
              hasTreatments={hasTreatments || anomalyMark === "Dent soignée"}
              isImplant={isImplant}
              isCrownOnImplant={isCrownOnImplant}
              isExtracted={Boolean(exoMark)}
              isCrowned={anomalyMark === "Dent couronnée"}
              isRootTreated={hasEndoRootTreatment(toothTreatments)}
              isCanalsMedicated={hasMedicatedCanalsTreatment(toothTreatments)}
              isCanalsPrepared={hasPreparedCanalsTreatment(toothTreatments)}
              isPulpotec={hasPulpotecTreatment(toothTreatments)}
              isTemporaryDressing={hasTemporaryDressingTreatment(toothTreatments)}
              isOpenTooth={hasOpenToothTreatment(toothTreatments)}
              isAccessCavity={hasAccessCavityTreatment(toothTreatments)}
              isDefinitiveFilled={
                anomalyMark === "Dent soignée" ||
                hasDefinitiveSoinTreatment(
                  toothTreatments,
                  (t) => getClinicalCategory(t).key === "soin"
                )
              }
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
              categoryKey={
                crownCategoryKey ||
                (anomalyMark === "Dent soignée" ? "soin" : null)
              }
              className="w-full h-full max-w-[40px] sm:max-w-[50px] lg:max-w-[58px]"
            />
          ) : anomalyMark ? (
            <span className="px-0.5 py-0.5 rounded bg-rose-100/90 border border-rose-200 text-rose-700 text-[7px] sm:text-[8.5px] font-extrabold tracking-tight leading-tight text-center max-w-full">
              {anomalyMark === "Avulsion ancienne" && l === "fr" ? (
                <span className="flex flex-col items-center leading-[1.1]">
                  <span className="whitespace-nowrap">Extraction</span>
                  <span className="whitespace-nowrap">déjà faite</span>
                </span>
              ) : (
                <span className="whitespace-nowrap">
                  {getAnomalyShortBadge(anomalyMark, l)}
                </span>
              )}
            </span>
          ) : isExtracted ? (
            <AnatomicalToothSvg
              toothNum={toothNum}
              isSelected={isMenuOpen}
              hasTreatments={true}
              isExtracted={true}
              extractionType={getExtractionTypeFromTreatments(toothTreatments)}
              tightViewBox={true}
              className="w-full h-full max-w-[40px] sm:max-w-[50px] lg:max-w-[58px]"
            />
          ) : null}
        </div>

        {isUpper && statusBadges}

        {!isUpper && (
          <span
            className={`pointer-events-none font-mono text-[10.5px] sm:text-xs lg:text-sm font-black leading-none shrink-0 ${
              isMenuOpen
                ? "text-blue-700"
                : exoMark
                ? "text-rose-700"
                : isMissingVisual
                ? "text-slate-400"
                : hasTreatments && dominantCategory
                ? dominantCategory.textClass
                : anomalyMark === "Dent soignée"
                ? "text-blue-600"
                : anomalyMark === "Dent couronnée"
                ? "text-emerald-600"
                : "text-slate-700"
            }`}
          >
            {toothNum}
          </span>
        )}
      </button>
    );
  };

  return (
    <section
      className={`rounded-2xl ${resolvedSectionBorder} shadow-md ${
        isOpen ? "bg-white p-4 sm:p-5 space-y-4" : `${resolvedHeaderBg} px-4 sm:px-5 py-3`
      }`}
    >
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-full flex items-center justify-between gap-2.5 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
              {titleOverride ||
                (l === "ar"
                  ? "3.3 الفحص داخل الفم / حالة الأسنان"
                  : l === "en"
                  ? "3.3 Intra-oral exam / Dental status"
                  : "3.3 Examen intra-oral / État dentaire")}
            </h3>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                hasModifications
                  ? "bg-amber-300 text-amber-950"
                  : "bg-[#b1eace] text-[#063820]"
              }`}
            >
              {hasModifications
                ? totalModificationsCount > 0
                  ? l === "ar"
                    ? `${totalModificationsCount} معدّل`
                    : l === "en"
                    ? `${totalModificationsCount} modified`
                    : `${totalModificationsCount} modifié(s)`
                  : l === "ar"
                  ? "مسجّل"
                  : l === "en"
                  ? "Filled"
                  : "Renseigné"
                : getOdfTerm("Aucun", l)}
            </span>
          </div>

          <span
            aria-label="Ouvrir"
            title="Ouvrir"
            className={`w-8 h-8 rounded-full bg-white ${odfTheme.hoverSoftBg} ${odfTheme.accentText} border border-slate-200/70 flex items-center justify-center transition-all shrink-0 shadow-sm group-hover:translate-y-0.5`}
          >
            <ChevronDown size={17} strokeWidth={2.6} />
          </span>
        </button>
      ) : (
        <>
          {/* En-tête de section avec boutons d'action */}
          <div className={`-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-3 rounded-t-[15px] ${resolvedHeaderBg} ${resolvedHeaderBorder} flex flex-wrap items-center justify-between gap-2.5`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                {titleOverride ||
                  (l === "ar"
                    ? "3.3 الفحص داخل الفم / حالة الأسنان"
                    : l === "en"
                    ? "3.3 Intra-oral exam / Dental status"
                    : "3.3 Examen intra-oral / État dentaire")}
              </h3>

              {/* Sélecteur Adulte / Lactéal (identique à l'odontogramme du programme) */}
              <div className={`inline-flex items-center p-0.5 bg-white/90 rounded-lg border ${odfTheme.subBorder} text-[10px] font-black uppercase tracking-wider shadow-2xs shrink-0`}>
                <button
                  type="button"
                  onClick={() => setDentitionType("adult")}
                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    dentitionType === "adult"
                      ? `${odfTheme.solidBg} text-white shadow-2xs`
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {l === "ar" ? "دائمة" : l === "en" ? "Adult" : "Adulte"}
                </button>
                <button
                  type="button"
                  onClick={() => setDentitionType("child")}
                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    dentitionType === "child"
                      ? `${odfTheme.solidBg} text-white shadow-2xs`
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {l === "ar" ? "لبنية" : l === "en" ? "Deciduous" : "Lactéal"}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setToothMenu(null);
                setIsOpen(false);
              }}
              title={
                l === "ar"
                  ? "طي القسم"
                  : l === "en"
                  ? "Collapse section"
                  : "Réduire la section"
              }
              className={`px-2.5 py-1 rounded-full bg-white ${odfTheme.accentText} ${odfTheme.hoverSoftBg} text-[11px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-2xs`}
            >
              <span>{l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}</span>
              <ChevronUp size={13} />
            </button>
          </div>

          {/* Odontogramme du patient pleine largeur */}
          <div dir="ltr" className="space-y-6 sm:space-y-8 py-1 sm:py-2 w-full min-w-0">
          {/* 1. MÂCHOIRE SUPÉRIEURE */}
          <div className={`${odfTheme.softBg} rounded-xl sm:rounded-3xl pt-3 pb-1.5 px-1.5 sm:p-4 border ${odfTheme.subBorder} shadow-xs w-full max-w-full min-w-0 overflow-hidden`}>
            <div className="md:hidden space-y-4 w-full min-w-0">
              <div
                className={`grid ${
                  dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                } gap-0.5 sm:gap-1 w-full min-w-0`}
              >
                {(dentitionType === "adult"
                  ? ADULT_MOBILE_ROWS[0]
                  : CHILD_MOBILE_ROWS[0]
                ).map(renderToothCell)}
              </div>
              <div
                className={`grid ${
                  dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                } gap-0.5 sm:gap-1 w-full min-w-0`}
              >
                {(dentitionType === "adult"
                  ? ADULT_MOBILE_ROWS[1]
                  : CHILD_MOBILE_ROWS[1]
                ).map(renderToothCell)}
              </div>
            </div>

            <div className="hidden md:block w-full">
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 w-full">
                <div
                  className={`grid ${
                    dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                  } gap-1 sm:gap-1.5 lg:gap-2 flex-1 min-w-0`}
                >
                  {teethArch.upper.right.map(renderToothCell)}
                </div>

                <div className="h-24 lg:h-28 w-0.5 bg-slate-300 rounded-full mx-1 sm:mx-1.5 shrink-0 flex items-center justify-center">
                  <span className={`w-1.5 h-1.5 rounded-full ${odfTheme.solidBg}`} />
                </div>

                <div
                  className={`grid ${
                    dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                  } gap-1 sm:gap-1.5 lg:gap-2 flex-1 min-w-0`}
                >
                  {teethArch.upper.left.map(renderToothCell)}
                </div>
              </div>
            </div>
          </div>

          {/* 2. MÂCHOIRE INFÉRIEURE */}
          <div className={`${odfTheme.softBg} rounded-xl sm:rounded-3xl pt-3 pb-1.5 px-1.5 sm:p-4 border ${odfTheme.subBorder} shadow-xs w-full max-w-full min-w-0 overflow-hidden`}>
            <div className="md:hidden space-y-4 w-full min-w-0">
              <div
                className={`grid ${
                  dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                } gap-0.5 sm:gap-1 w-full min-w-0`}
              >
                {(dentitionType === "adult"
                  ? ADULT_MOBILE_ROWS[2]
                  : CHILD_MOBILE_ROWS[2]
                ).map(renderToothCell)}
              </div>
              <div
                className={`grid ${
                  dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                } gap-0.5 sm:gap-1 w-full min-w-0`}
              >
                {(dentitionType === "adult"
                  ? ADULT_MOBILE_ROWS[3]
                  : CHILD_MOBILE_ROWS[3]
                ).map(renderToothCell)}
              </div>
            </div>

            <div className="hidden md:block w-full">
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 w-full">
                <div
                  className={`grid ${
                    dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                  } gap-1 sm:gap-1.5 lg:gap-2 flex-1 min-w-0`}
                >
                  {teethArch.lower.right.map(renderToothCell)}
                </div>

                <div className="h-24 lg:h-28 w-0.5 bg-slate-300 rounded-full mx-1 sm:mx-1.5 shrink-0 flex items-center justify-center">
                  <span className={`w-1.5 h-1.5 rounded-full ${odfTheme.solidBg}`} />
                </div>

                <div
                  className={`grid ${
                    dentitionType === "adult" ? "grid-cols-8" : "grid-cols-5"
                  } gap-1 sm:gap-1.5 lg:gap-2 flex-1 min-w-0`}
                >
                  {teethArch.lower.left.map(renderToothCell)}
                </div>
              </div>
            </div>
          </div>
        </div>
        </>
      )}

      {/* Menu contextuel rapide affiché à droite ou à gauche de la dent selon l'espace */}
      {toothMenu &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-odf-tooth-menu="true"
            dir={isRtl ? "rtl" : "ltr"}
            style={{
              position: "fixed",
              left: `${toothMenu.x}px`,
              top: `${toothMenu.y}px`,
              maxHeight: "calc(100vh - 24px)",
            }}
            className="z-[10060] w-[340px] rounded-2xl bg-white border border-slate-300/90 shadow-2xl shadow-slate-900/25 overflow-y-auto"
          >
            {/* En-tête du menu */}
            <div className={`${odfTheme.cardHeaderBg} text-white px-3.5 py-2.5 flex items-center justify-between sticky top-0 z-10`}>
              <div className="flex items-center gap-2">
                <span
                  dir="ltr"
                  className="px-2 py-0.5 rounded-md bg-white/15 font-mono text-xs font-black tracking-wide"
                >
                  #{toothMenu.toothNum}
                </span>
                <span className={`text-[11px] font-black uppercase tracking-wider ${odfTheme.accentIcon}`}>
                  {l === "ar"
                    ? "الحالة والطلبات"
                    : l === "en"
                    ? "Status & Requests"
                    : "État & Demandes"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setToothMenu(null)}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                title={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
              >
                <X size={13} />
              </button>
            </div>

            <div className="p-2.5 space-y-2.5 bg-slate-50/70">
              {/* Catégorie 1 : Demande Extraction */}
              <div className="rounded-xl bg-rose-50/90 border border-rose-200 p-2 space-y-1.5">
                <div className="flex items-center gap-1.5 px-1 text-[10px] font-black uppercase tracking-wider text-rose-800">
                  <Ban size={12} className="shrink-0" />
                  <span>
                    {l === "ar"
                      ? "طلب قلع"
                      : l === "en"
                      ? "Extraction request"
                      : "Demande Extraction"}
                  </span>
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      toggleToothExo(toothMenu.toothNum, "delabre");
                      setToothMenu(null);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                      data.demandesExo[toothMenu.toothNum] === "delabre"
                        ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                        : "bg-white text-rose-950 border-rose-200/80 hover:bg-rose-100/70"
                    }`}
                  >
                    <span>
                      {l === "ar"
                        ? "متهدم للقلع"
                        : l === "en"
                        ? "Decayed for extraction"
                        : "Délabré à extraire"}
                    </span>
                    {data.demandesExo[toothMenu.toothNum] === "delabre" && (
                      <Check size={13} strokeWidth={3} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleToothExo(toothMenu.toothNum, "ortho");
                      setToothMenu(null);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                      data.demandesExo[toothMenu.toothNum] === "ortho"
                        ? "bg-rose-600 text-white border-rose-600 shadow-2xs"
                        : "bg-white text-rose-950 border-rose-200/80 hover:bg-rose-100/70"
                    }`}
                  >
                    <span>
                      {l === "ar"
                        ? "للقلع لأسباب تقويمية"
                        : l === "en"
                        ? "Extract for ortho reason"
                        : "À extraire pour raison ortho"}
                    </span>
                    {data.demandesExo[toothMenu.toothNum] === "ortho" && (
                      <Check size={13} strokeWidth={3} />
                    )}
                  </button>
                </div>
              </div>

              {/* Catégorie 2 : Demande Soins */}
              <div className="rounded-xl bg-sky-50/90 border border-sky-200 p-2 space-y-1.5">
                <div className="flex items-center gap-1.5 px-1 text-[10px] font-black uppercase tracking-wider text-sky-900">
                  <Stethoscope size={12} className="shrink-0" />
                  <span>
                    {l === "ar"
                      ? "طلب علاج"
                      : l === "en"
                      ? "Treatment request"
                      : "Demande Soins"}
                  </span>
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      toggleToothSoin(toothMenu.toothNum, "soigner");
                      setToothMenu(null);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                      data.demandesSoins[toothMenu.toothNum] === "soigner"
                        ? "bg-amber-500 text-slate-950 border-amber-500 shadow-2xs"
                        : "bg-white text-amber-950 border-amber-200/90 hover:bg-amber-50"
                    }`}
                  >
                    <span>
                      {l === "ar"
                        ? "للعلاج"
                        : l === "en"
                        ? "Needs treatment"
                        : "À soigner"}
                    </span>
                    {data.demandesSoins[toothMenu.toothNum] === "soigner" && (
                      <Check size={13} strokeWidth={3} />
                    )}
                  </button>
                </div>
              </div>

              {/* Catégorie 3 : État dentaire / Anomalie */}
              <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 p-2 space-y-1.5">
                <div className="flex items-center gap-1.5 px-1 text-[10px] font-black uppercase tracking-wider text-emerald-900">
                  <Search size={12} className="shrink-0" />
                  <span>
                    {l === "ar"
                      ? "حالة السن / الشذوذ"
                      : l === "en"
                      ? "Dental status / Anomaly"
                      : "État dentaire / Anomalie"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ANOMALY_OPTIONS.map((opt) => {
                    const isSelected = data.anomalies[toothMenu.toothNum] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          toggleToothAnomaly(toothMenu.toothNum, opt);
                          setToothMenu(null);
                        }}
                        className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-bold text-left cursor-pointer transition-all ${
                          isSelected
                            ? `${odfTheme.solidBg} text-white border-transparent shadow-2xs`
                            : "bg-white text-slate-800 border-emerald-200/80 hover:bg-emerald-100/70"
                        }`}
                      >
                        <span className="truncate">{getAnomalyDisplayLabel(opt, l)}</span>
                        {isSelected && (
                          <Check size={11} strokeWidth={3} className="shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(data.demandesExo[toothMenu.toothNum] ||
                data.demandesSoins[toothMenu.toothNum] ||
                data.anomalies[toothMenu.toothNum]) && (
                <button
                  type="button"
                  onClick={() => {
                    clearToothMarkings(toothMenu.toothNum);
                    setToothMenu(null);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white hover:bg-rose-100 border border-slate-200 hover:border-rose-300 text-slate-700 hover:text-rose-700 text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors shadow-2xs"
                >
                  <Eraser size={12} />
                  <span>
                    {l === "ar"
                      ? "مسح هذه السن"
                      : l === "en"
                      ? "Clear this tooth"
                      : "Effacer cette dent"}
                  </span>
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};

export default OdfExamenEtatDentaireSection;
