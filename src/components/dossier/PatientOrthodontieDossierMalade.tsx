import React, { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, ClipboardList, Clock, RotateCcw } from "lucide-react";
import {
  ODFAntecedentOrthodontique,
  ODFDossierData,
  ODFPlanTraitement,
  ODFRepriseTraitement,
  Patient,
  Treatment,
} from "../../types";
import OdfExamenFaceDiagram from "./OdfExamenFaceDiagram";
import OdfExamenProfilDiagram from "./OdfExamenProfilDiagram";
import OdfExamenOcclusionDiagram from "./OdfExamenOcclusionDiagram";
import OdfExamenEspaceDiagram from "./OdfExamenEspaceDiagram";
import OdfExamenEtatDentaireSection, {
  DEFAULT_EXAMEN_ETAT_DENTAIRE,
} from "./OdfExamenEtatDentaireSection";
import OdfPatientMediaSection, {
  OdfPatientMediaSectionProps,
} from "./OdfPatientMediaSection";
import OdfCephalometrieSection, {
  DEFAULT_ODF_CEPHALOMETRY,
} from "./OdfCephalometrieSection";
import { getOdfTerm } from "../../lib/translations";
import ConfirmDialog from "../ui/ConfirmDialog";
import { useCurrency, useOdfTheme } from "../../context/SettingsContext";

export const MALOCCLUSION_OPTIONS = [
  "Béance",
  "Articulé croisé",
  "Supraclusion",
  "Bout à bout",
  "Inversion d'occlusion",
  "Latérodéviation",
] as const;

export const ODF_APPLIANCE_OPTIONS = [
  "Aucun",
  "Multi-attaches métallique",
  "Multi-attaches céramique",
  "Multi-attaches autoligaturant",
  "Appareil amovible",
  "Aligneurs",
  "Appareil fonctionnel",
  "Disjoncteur",
  "Contention",
  "Autre",
] as const;

export const ODF_ARCADE_OPTIONS = [
  "Non précisée",
  "Supérieure",
  "Inférieure",
  "Les deux",
] as const;

const FDI_UPPER_TEETH = [
  "18", "17", "16", "15", "14", "13", "12", "11",
  "21", "22", "23", "24", "25", "26", "27", "28",
];

const FDI_LOWER_TEETH = [
  "48", "47", "46", "45", "44", "43", "42", "41",
  "31", "32", "33", "34", "35", "36", "37", "38",
];

export const DEFAULT_ANTECEDENT_ODF: ODFAntecedentOrthodontique = {
  hasAntecedent: "Non",
  typeAppareil: "Aucun",
  typeAppareilAutre: "",
  anneeTraitement: "",
  arcade: "Non précisée",
  extractionsEffectuees: "Non",
  dentsExtraites: "",
  actesRealises: "",
  observations: "",
};

export const DEFAULT_REPRISE_TRAITEMENT: ODFRepriseTraitement = {
  isReprise: "Non",
  appareilDejaPose: "Non",
  typeAppareil: "Aucun",
  typeAppareilAutre: "",
  arcade: "Non précisée",
  anneeDebut: "",
  extractionsEffectuees: "Non",
  dentsExtraites: "",
  observations: "",
};

export const DEFAULT_PLAN_TRAITEMENT: ODFPlanTraitement = {
  planText: "",
  dureeValeur: "",
  dureeMois: "",
  dureeSeances: "",
  dureeUnite: "Mois",
  prixTotal: "",
};

export const DEFAULT_ODF_DOSSIER: ODFDossierData = {
  motifConsultation: "",
  examenDeFace: {
    symetrie: "",
    egaliteEtages: "",
    etageInferieur: "",
    sourireGingival: "",
    observations: "",
  },
  examenDeProfil: {
    profil: "",
    planFrancfort: "",
    angleNasoLabial: "",
    levres: "",
    observations: "",
  },
  examenRelationsOcclusion: {
    relationMolaireGauche: "",
    relationMolaireDroit: "",
    relationCanineGauche: "",
    relationCanineDroit: "",
    ligneMediane: "",
    overjet: "",
    overbite: "",
    courbeDeSpee: "",
    malocclusions: [],
    observations: "",
  },
  examenEspaceEncombrement: {
    diasteme: "",
    encombrementArcadeSup: "",
    encombrementArcadeInf: "",
    formeArcade: "",
    hygiene: "",
    observations: "",
  },
  examenEtatDentaire: {
    demandesExo: {},
    demandesSoins: {},
    anomalies: {},
    demandeDetartrage: "",
    observations: "",
  },
  antecedentOrthodontique: { ...DEFAULT_ANTECEDENT_ODF },
  repriseTraitement: { ...DEFAULT_REPRISE_TRAITEMENT },
  cephalometrie: { ...DEFAULT_ODF_CEPHALOMETRY },
  planDeTraitement: { ...DEFAULT_PLAN_TRAITEMENT },
  visibleSections: {
    etatDentaire: false,
    antecedent: false,
    repriseTraitement: false,
  },
  seances: [],
};

export function hasExamenEtatDentaireData(
  etat?: ODFDossierData["examenEtatDentaire"] | null
): boolean {
  if (!etat) return false;
  return (
    Object.keys(etat.demandesExo || {}).length > 0 ||
    Object.keys(etat.demandesSoins || {}).length > 0 ||
    Object.keys(etat.anomalies || {}).length > 0 ||
    Boolean(etat.demandeDetartrage?.trim()) ||
    Boolean(etat.observations?.trim())
  );
}

export function hasAntecedentDetails(a: ODFAntecedentOrthodontique): boolean {
  const typeAppareil = (a.typeAppareil || "").trim();
  const arcade = (a.arcade || "").trim();
  const extractionsEffectuees = (a.extractionsEffectuees || "").trim();
  return (
    (typeAppareil !== "" && typeAppareil !== "Aucun") ||
    Boolean(a.typeAppareilAutre?.trim()) ||
    (arcade !== "" && arcade !== "Non précisée") ||
    Boolean(a.anneeTraitement?.trim()) ||
    (extractionsEffectuees !== "" &&
      extractionsEffectuees.toLowerCase() !== "non") ||
    Boolean(a.dentsExtraites?.trim()) ||
    Boolean(a.actesRealises?.trim()) ||
    Boolean(a.observations?.trim())
  );
}

export function hasRepriseDetails(r: ODFRepriseTraitement): boolean {
  const appareilDejaPose = (r.appareilDejaPose || "").trim();
  const typeAppareil = (r.typeAppareil || "").trim();
  const arcade = (r.arcade || "").trim();
  const extractionsEffectuees = (r.extractionsEffectuees || "").trim();
  return (
    (appareilDejaPose !== "" && appareilDejaPose.toLowerCase() !== "non") ||
    (typeAppareil !== "" && typeAppareil !== "Aucun") ||
    Boolean(r.typeAppareilAutre?.trim()) ||
    (arcade !== "" && arcade !== "Non précisée") ||
    Boolean(r.anneeDebut?.trim()) ||
    (extractionsEffectuees !== "" &&
      extractionsEffectuees.toLowerCase() !== "non") ||
    Boolean(r.dentsExtraites?.trim()) ||
    Boolean(r.observations?.trim())
  );
}

export function mergeWithDefaultOdfDossier(
  raw?: Partial<ODFDossierData> | Record<string, any> | null
): ODFDossierData {
  const legacyDentaire = (raw as any)?.examenDentaire;
  const legacyHistorique = (raw as any)?.historique;
  const rawProfil = (raw as any)?.examenDeProfil?.profil;
  const normalizedProfil: ODFDossierData["examenDeProfil"]["profil"] =
    rawProfil === "Droit" ||
    rawProfil === "Convexe" ||
    rawProfil === "Concave"
      ? rawProfil
      : "";

  const mergedEtatDentaire = {
    ...DEFAULT_EXAMEN_ETAT_DENTAIRE,
    ...(raw?.examenEtatDentaire || {}),
    demandesExo: raw?.examenEtatDentaire?.demandesExo || {},
    demandesSoins: raw?.examenEtatDentaire?.demandesSoins || {},
    anomalies: raw?.examenEtatDentaire?.anomalies || {},
    demandeDetartrage: raw?.examenEtatDentaire?.demandeDetartrage || "",
  };

  const mergedAntecedent: ODFAntecedentOrthodontique = {
    ...DEFAULT_ANTECEDENT_ODF,
    ...(raw?.antecedentOrthodontique || {}),
  };

  const mergedReprise: ODFRepriseTraitement = {
    ...DEFAULT_REPRISE_TRAITEMENT,
    ...(raw?.repriseTraitement || {}),
  };

  const hasEtatData = hasExamenEtatDentaireData(mergedEtatDentaire);
  const hasAntecedentData =
    mergedAntecedent.hasAntecedent === "Oui" ||
    hasAntecedentDetails(mergedAntecedent);
  const hasRepriseData =
    mergedReprise.isReprise === "Oui" || hasRepriseDetails(mergedReprise);

  const rawVisible = raw?.visibleSections;

  return {
    motifConsultation:
      raw?.motifConsultation ?? legacyHistorique?.motifConsultation ?? "",
    examenDeFace: {
      ...DEFAULT_ODF_DOSSIER.examenDeFace,
      ...(raw?.examenDeFace || {}),
    },
    examenDeProfil: {
      ...DEFAULT_ODF_DOSSIER.examenDeProfil,
      ...(raw?.examenDeProfil || {}),
      profil: normalizedProfil,
    },
    examenRelationsOcclusion: {
      ...DEFAULT_ODF_DOSSIER.examenRelationsOcclusion,
      ...(raw?.examenRelationsOcclusion || {}),
      relationMolaireGauche:
        raw?.examenRelationsOcclusion?.relationMolaireGauche ||
        (raw as any)?.examenRelationsOcclusion?.relationMolaire ||
        DEFAULT_ODF_DOSSIER.examenRelationsOcclusion.relationMolaireGauche,
      relationMolaireDroit:
        raw?.examenRelationsOcclusion?.relationMolaireDroit ||
        (raw as any)?.examenRelationsOcclusion?.relationMolaire ||
        DEFAULT_ODF_DOSSIER.examenRelationsOcclusion.relationMolaireDroit,
      relationCanineGauche:
        raw?.examenRelationsOcclusion?.relationCanineGauche ||
        (raw as any)?.examenRelationsOcclusion?.relationCanine ||
        DEFAULT_ODF_DOSSIER.examenRelationsOcclusion.relationCanineGauche,
      relationCanineDroit:
        raw?.examenRelationsOcclusion?.relationCanineDroit ||
        (raw as any)?.examenRelationsOcclusion?.relationCanine ||
        DEFAULT_ODF_DOSSIER.examenRelationsOcclusion.relationCanineDroit,
      ligneMediane:
        raw?.examenRelationsOcclusion?.ligneMediane ||
        legacyDentaire?.ligneMediane ||
        DEFAULT_ODF_DOSSIER.examenRelationsOcclusion.ligneMediane,
      overjet:
        raw?.examenRelationsOcclusion?.overjet !== undefined
          ? String(raw.examenRelationsOcclusion.overjet)
          : legacyDentaire?.overjet !== undefined
          ? String(legacyDentaire.overjet)
          : DEFAULT_ODF_DOSSIER.examenRelationsOcclusion.overjet,
      overbite:
        raw?.examenRelationsOcclusion?.overbite !== undefined
          ? String(raw.examenRelationsOcclusion.overbite)
          : legacyDentaire?.overbite !== undefined
          ? String(legacyDentaire.overbite)
          : DEFAULT_ODF_DOSSIER.examenRelationsOcclusion.overbite,
      malocclusions: Array.isArray(raw?.examenRelationsOcclusion?.malocclusions)
        ? raw!.examenRelationsOcclusion!.malocclusions
        : [],
    },
    examenEspaceEncombrement: {
      ...DEFAULT_ODF_DOSSIER.examenEspaceEncombrement,
      ...(raw?.examenEspaceEncombrement || {}),
      diasteme:
        raw?.examenEspaceEncombrement?.diasteme ||
        legacyDentaire?.diasteme ||
        DEFAULT_ODF_DOSSIER.examenEspaceEncombrement.diasteme,
      formeArcade:
        raw?.examenEspaceEncombrement?.formeArcade ||
        legacyDentaire?.formeArcade ||
        DEFAULT_ODF_DOSSIER.examenEspaceEncombrement.formeArcade,
      hygiene:
        raw?.examenEspaceEncombrement?.hygiene ||
        legacyDentaire?.hygiene ||
        DEFAULT_ODF_DOSSIER.examenEspaceEncombrement.hygiene,
    },
    examenEtatDentaire: mergedEtatDentaire,
    antecedentOrthodontique: mergedAntecedent,
    repriseTraitement: mergedReprise,
    cephalometrie: {
      ...DEFAULT_ODF_CEPHALOMETRY,
      ...(raw?.cephalometrie || {}),
      landmarks: Array.isArray(raw?.cephalometrie?.landmarks)
        ? raw!.cephalometrie!.landmarks
        : [],
      results: Array.isArray(raw?.cephalometrie?.results)
        ? raw!.cephalometrie!.results
        : [],
    },
    planDeTraitement: (() => {
      const rawPlan = raw?.planDeTraitement;
      const dureeUnite: "Mois" | "Séances" =
        rawPlan?.dureeUnite === "Séances" ? "Séances" : "Mois";
      const legacyVal = rawPlan?.dureeValeur || "";
      const dureeMois =
        rawPlan?.dureeMois !== undefined
          ? rawPlan.dureeMois
          : dureeUnite === "Mois"
          ? legacyVal
          : "";
      const dureeSeances =
        rawPlan?.dureeSeances !== undefined
          ? rawPlan.dureeSeances
          : dureeUnite === "Séances"
          ? legacyVal
          : "";
      return {
        ...DEFAULT_PLAN_TRAITEMENT,
        ...(rawPlan || {}),
        dureeUnite,
        dureeMois,
        dureeSeances,
        dureeValeur: dureeUnite === "Séances" ? dureeSeances : dureeMois,
      };
    })(),
    visibleSections: {
      etatDentaire:
        typeof rawVisible?.etatDentaire === "boolean"
          ? rawVisible.etatDentaire
          : hasEtatData,
      antecedent:
        typeof rawVisible?.antecedent === "boolean"
          ? rawVisible.antecedent
          : hasAntecedentData,
      repriseTraitement:
        typeof rawVisible?.repriseTraitement === "boolean"
          ? rawVisible.repriseTraitement
          : hasRepriseData,
    },
    seances: Array.isArray(raw?.seances) ? raw.seances : [],
    collagesBrackets: Array.isArray(raw?.collagesBrackets)
      ? raw.collagesBrackets
      : [],
    versements: Array.isArray(raw?.versements) ? raw.versements : [],
    bilanCliniqueInitial: Array.isArray(raw?.bilanCliniqueInitial)
      ? raw.bilanCliniqueInitial.slice(0, 5).map((item, idx) => ({
          id: item?.id || `bilan-${idx + 1}`,
          titre: typeof item?.titre === "string" ? item.titre : "",
          description:
            typeof item?.description === "string" ? item.description : "",
        }))
      : undefined,
    prochainRdv: raw?.prochainRdv
      ? {
          date: raw.prochainRdv.date || "",
          observations: raw.prochainRdv.observations || "",
        }
      : undefined,
    updatedAt: raw?.updatedAt,
  };
}

type Tone = "good" | "warn" | "alert" | "neutral";

function getToneButtonClasses(tone: Tone): {
  button: string;
  iconBox: string;
  iconText: string;
} {
  if (tone === "neutral") {
    return {
      button:
        "bg-slate-100 hover:bg-sky-50 text-slate-500 border-slate-300 border-dashed",
      iconBox: "bg-slate-200/70 text-slate-500",
      iconText: "text-slate-500",
    };
  }
  if (tone === "good") {
    return {
      button:
        "bg-[#b1eace] hover:bg-[#9edfc1] text-[#063820] border-[#0f2e22]/80",
      iconBox: "bg-[#2ec77e]/45 text-[#063820]",
      iconText: "text-[#063820]",
    };
  }
  if (tone === "warn") {
    return {
      button:
        "bg-[#fbbf24] hover:bg-[#f5b00b] text-[#3a2204] border-[#3d2506]/80",
      iconBox: "bg-[#d99b08]/35 text-[#3a2204]",
      iconText: "text-[#3a2204]",
    };
  }
  return {
    button:
      "bg-[#f78ea5] hover:bg-[#f37792] text-[#350512] border-[#3b0b18]/85",
    iconBox: "bg-[#d62e56]/30 text-[#350512]",
    iconText: "text-[#350512]",
  };
}

function cycleValue<T extends string>(
  current: string,
  options: readonly T[]
): T | "" {
  const idx = options.indexOf(current as T);
  if (idx === -1) return options[0];
  if (idx === options.length - 1) return "";
  return options[idx + 1];
}

interface DropdownInputFieldProps {
  id: string;
  label: string;
  value: string;
  options: readonly string[];
  onChange: (nextValue: string) => void;
  placeholder?: string;
  tone?: Tone;
  disabled?: boolean;
  className?: string;
  lang?: "fr" | "ar" | "en";
}

function DropdownInputField({
  id,
  label,
  value,
  options,
  onChange,
  placeholder,
  tone = "good",
  disabled = false,
  className = "",
  lang = "fr",
}: DropdownInputFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isRtl = lang === "ar";
  const resolvedPlaceholder =
    placeholder ??
    (lang === "ar"
      ? "اختر أو اكتب..."
      : lang === "en"
      ? "Select or enter..."
      : "Sélectionner ou saisir...");

  useEffect(() => {
    if (disabled && isOpen) {
      setIsOpen(false);
    }
  }, [disabled, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
        setIsTyping(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setIsTyping(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  const odfTheme = useOdfTheme();

  const borderAccent =
    tone === "alert"
      ? "border-rose-300 focus-within:border-rose-500 focus-within:ring-rose-500/20"
      : tone === "warn"
      ? "border-amber-300 focus-within:border-amber-500 focus-within:ring-amber-500/20"
      : `border-slate-200 ${odfTheme.focusWithinInput}`;

  const displayValue = isTyping ? value : getOdfTerm(value, lang);

  return (
    <div ref={containerRef} className={`relative min-w-0 ${className}`}>
      <label
        htmlFor={id}
        className={`block text-[11px] font-bold ${odfTheme.accentText} mb-1 truncate`}
      >
        {label}
      </label>

      <div
        className={`w-full h-11 rounded-xl border-[1.5px] flex items-center transition-all shadow-2xs ${
          disabled
            ? "bg-slate-100 border-slate-200/80 opacity-65 cursor-not-allowed"
            : `bg-white focus-within:ring-2 ${borderAccent}`
        }`}
      >
        <input
          id={id}
          type="text"
          disabled={disabled}
          value={displayValue}
          onFocus={() => {
            if (!disabled) setIsOpen(true);
          }}
          onBlur={() => {
            setIsTyping(false);
          }}
          onClick={() => {
            if (!disabled) setIsOpen(true);
          }}
          onChange={(e) => {
            if (disabled) return;
            setIsTyping(true);
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          placeholder={resolvedPlaceholder}
          autoComplete="off"
          className={`flex-1 min-w-0 h-full px-3.5 bg-transparent text-xs font-bold placeholder:font-medium outline-none ${
            disabled
              ? "text-slate-400 placeholder:text-slate-400 cursor-not-allowed"
              : "text-slate-800 placeholder:text-slate-400"
          }`}
        />
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          onClick={() => {
            if (!disabled) setIsOpen((prev) => !prev);
          }}
          aria-label={
            lang === "ar"
              ? `عرض خيارات ${label}`
              : lang === "en"
              ? `Show options for ${label}`
              : `Afficher les options pour ${label}`
          }
          className={`h-full px-2.5 flex items-center justify-center shrink-0 transition-colors ${
            disabled
              ? "text-slate-300 cursor-not-allowed"
              : `text-slate-500 hover:text-slate-900 cursor-pointer`
          }`}
        >
          <ChevronDown
            size={15}
            className={`transition-transform duration-150 ${
              isOpen && !disabled ? `rotate-180 ${odfTheme.accentText}` : ""
            }`}
          />
        </button>
      </div>

      {isOpen && !disabled && (
        <div className={`absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl bg-white border ${odfTheme.subBorder} shadow-xl py-1.5 max-h-56 overflow-y-auto`}>
          {options.map((opt) => {
            const isSelected =
              value.trim().toLowerCase() === opt.trim().toLowerCase();
            return (
              <button
                key={opt}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                }}
                onClick={() => {
                  setIsTyping(false);
                  onChange(opt);
                  setIsOpen(false);
                }}
                className={`w-full px-3 py-2 ${
                  isRtl ? "text-right" : "text-left"
                } text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected
                    ? `${odfTheme.solidBg} text-white`
                    : `text-slate-700 ${odfTheme.hoverSoftBg}`
                }`}
              >
                <span className="truncate">{getOdfTerm(opt, lang)}</span>
                {isSelected && <Check size={12} strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface SectionHeaderProps {
  title: string;
  onToggleCollapse?: () => void;
  lang?: "fr" | "ar" | "en";
  headerClassName?: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  onToggleCollapse,
  lang = "fr",
  headerClassName,
}) => {
  const odfTheme = useOdfTheme();
  const resolvedHeaderClassName = headerClassName || odfTheme.cardHeaderBg;
  return (
    <div className={`-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-3 rounded-t-[15px] ${resolvedHeaderClassName} border-b ${odfTheme.headerDividerBorder} flex items-center justify-between gap-2.5`}>
      <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate min-w-0">
        {title}
      </h3>

      {onToggleCollapse && (
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={
              lang === "ar"
                ? "طي القسم"
                : lang === "en"
                ? "Collapse section"
                : "Réduire la section"
            }
            className={`px-2.5 py-1 rounded-full bg-white ${odfTheme.accentText} ${odfTheme.hoverSoftBg} text-[11px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-2xs`}
          >
            <span>{lang === "ar" ? "إغلاق" : lang === "en" ? "Close" : "Fermer"}</span>
            <ChevronUp size={13} />
          </button>
        </div>
      )}
    </div>
  );
};

export interface PatientOrthodontieDossierMaladeProps {
  patient?: Patient;
  allTreatments?: Treatment[];
  storage?: OdfPatientMediaSectionProps["storage"];
  data: ODFDossierData;
  onChange: (next: ODFDossierData) => void;
  lang?: string;
  onModalOpenChange?: (open: boolean) => void;
  isAnalyseOpen?: boolean;
  onAnalyseOpenChange?: (open: boolean) => void;
}

export const PatientOrthodontieDossierMalade: React.FC<
  PatientOrthodontieDossierMaladeProps
> = ({ patient, allTreatments, storage, data, onChange, lang = "fr", onModalOpenChange, isAnalyseOpen, onAnalyseOpenChange }) => {
  const l: "fr" | "ar" | "en" =
    lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const currency = useCurrency(l);
  const odfTheme = useOdfTheme();
  const [isExtractedTeethPickerOpen, setIsExtractedTeethPickerOpen] =
    useState(false);
  const [
    isRepriseExtractedTeethPickerOpen,
    setIsRepriseExtractedTeethPickerOpen,
  ] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  useEffect(() => {
    onModalOpenChange?.(isResetConfirmOpen);
  }, [isResetConfirmOpen, onModalOpenChange]);

  useEffect(() => {
    if (!isResetConfirmOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setIsResetConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc, true);
    return () => window.removeEventListener("keydown", handleEsc, true);
  }, [isResetConfirmOpen]);

  const antecedentData: ODFAntecedentOrthodontique = {
    ...DEFAULT_ANTECEDENT_ODF,
    ...(data.antecedentOrthodontique || {}),
  };
  const repriseData: ODFRepriseTraitement = {
    ...DEFAULT_REPRISE_TRAITEMENT,
    ...(data.repriseTraitement || {}),
  };

  const hasAntecedentData =
    (antecedentData.hasAntecedent || "").trim().toLowerCase() === "oui" ||
    hasAntecedentDetails(antecedentData);

  const hasRepriseData =
    (repriseData.isReprise || "").trim().toLowerCase() === "oui" ||
    hasRepriseDetails(repriseData);

  const [isAntecedentOpen, setIsAntecedentOpen] =
    useState<boolean>(hasAntecedentData);
  const [isRepriseOpen, setIsRepriseOpen] = useState<boolean>(hasRepriseData);

  const effectiveAntecedentOpen = hasAntecedentData || isAntecedentOpen;
  const effectiveRepriseOpen = hasRepriseData || isRepriseOpen;

  useEffect(() => {
    setIsAntecedentOpen(hasAntecedentData);
  }, [patient?.id]);

  useEffect(() => {
    setIsRepriseOpen(hasRepriseData);
  }, [patient?.id]);

  useEffect(() => {
    if (hasAntecedentData) {
      setIsAntecedentOpen(true);
    }
  }, [hasAntecedentData]);

  useEffect(() => {
    if (hasRepriseData) {
      setIsRepriseOpen(true);
    }
  }, [hasRepriseData]);

  const isAppareilDejaPoseOui = repriseData.appareilDejaPose
    .trim()
    .toLowerCase()
    .startsWith("oui");

  const getOuiWarnTone = (val: string): Tone =>
    val.trim() !== "" && val.trim().toLowerCase() !== "non" ? "warn" : "good";
  const getExtractionsTone = (val: string): Tone =>
    val.trim() !== "" && val.trim().toLowerCase() !== "non" ? "alert" : "good";
  const getApplianceTone = (val: string): Tone =>
    !val.trim() || val.trim() === "Aucun" ? "good" : "warn";
  const getArcadeTone = (val: string): Tone =>
    !val.trim() || val.trim() === "Non précisée" ? "good" : "warn";

  const selectedExtractedTeethList = antecedentData.dentsExtraites
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const selectedRepriseExtractedTeethList = (repriseData.dentsExtraites || "")
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const updateAntecedent = (patch: Partial<ODFAntecedentOrthodontique>) => {
    const next: ODFAntecedentOrthodontique = {
      ...antecedentData,
      ...patch,
    };
    next.hasAntecedent = hasAntecedentDetails(next) ? "Oui" : "Non";
    onChange({
      ...data,
      antecedentOrthodontique: next,
    });
  };

  const toggleExtractedTooth = (tooth: string) => {
    const exists = selectedExtractedTeethList.includes(tooth);
    const nextTeeth = exists
      ? selectedExtractedTeethList.filter((t) => t !== tooth)
      : [...selectedExtractedTeethList, tooth];
    updateAntecedent({
      dentsExtraites: nextTeeth.join(", "),
      extractionsEffectuees: nextTeeth.length > 0 ? "Oui" : "Non",
    });
  };

  const updateReprise = (patch: Partial<ODFRepriseTraitement>) => {
    const next: ODFRepriseTraitement = {
      ...repriseData,
      ...patch,
    };
    next.isReprise = hasRepriseDetails(next) ? "Oui" : "Non";
    onChange({
      ...data,
      repriseTraitement: next,
    });
  };

  const toggleRepriseExtractedTooth = (tooth: string) => {
    const exists = selectedRepriseExtractedTeethList.includes(tooth);
    const nextTeeth = exists
      ? selectedRepriseExtractedTeethList.filter((t) => t !== tooth)
      : [...selectedRepriseExtractedTeethList, tooth];
    updateReprise({
      dentsExtraites: nextTeeth.join(", "),
      extractionsEffectuees: nextTeeth.length > 0 ? "Oui" : "Non",
    });
  };

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="space-y-4">

      {/* Rangée : 1. Examen de face & 2. Examen de profil côte à côte */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* 1. EXAMEN DE FACE */}
        <section className={`rounded-2xl bg-[#ffffff] border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
          <div className="space-y-4">
            <SectionHeader
              lang={l}
              title={
                l === "ar"
                  ? "1. الفحص الأمامي للوجه"
                  : l === "en"
                  ? "1. Frontal Facial Exam"
                  : "1. Examen de face"
              }
            />

            <OdfExamenFaceDiagram
              lang={l}
              value={data.examenDeFace}
              isExpanded={false}
              onChange={(nextFace) =>
                onChange({
                  ...data,
                  examenDeFace: nextFace,
                })
              }
            />
          </div>

          <div className="pt-2.5 border-t border-slate-200/80">
            <textarea
              rows={2}
              value={data.examenDeFace.observations || ""}
              onChange={(e) =>
                onChange({
                  ...data,
                  examenDeFace: {
                    ...data.examenDeFace,
                    observations: e.target.value,
                  },
                })
              }
              placeholder={
                l === "ar"
                  ? "ملاحظات الفحص الأمامي..."
                  : l === "en"
                  ? "Frontal exam observations..."
                  : "Observations de l'examen de face..."
              }
              className={`w-full rounded-xl bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 focus:bg-white ${odfTheme.focusInput} focus:ring-2 resize-none`}
            />
          </div>
        </section>

        {/* 2. EXAMEN DE PROFIL */}
        <section className={`rounded-2xl bg-[#ffffff] border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
          <div className="space-y-4">
            <SectionHeader
              lang={l}
              title={
                l === "ar"
                  ? "2. الفحص الجانبي للوجه"
                  : l === "en"
                  ? "2. Profile Exam"
                  : "2. Examen de profil"
              }
            />

            <OdfExamenProfilDiagram
              lang={l}
              value={data.examenDeProfil}
              isExpanded={false}
              onChange={(nextProfil) =>
                onChange({
                  ...data,
                  examenDeProfil: nextProfil,
                })
              }
            />
          </div>

          <div className="pt-2.5 border-t border-slate-200/80">
            <textarea
              rows={2}
              value={data.examenDeProfil.observations || ""}
              onChange={(e) =>
                onChange({
                  ...data,
                  examenDeProfil: {
                    ...data.examenDeProfil,
                    observations: e.target.value,
                  },
                })
              }
              placeholder={
                l === "ar"
                  ? "ملاحظات الفحص الجانبي..."
                  : l === "en"
                  ? "Profile exam observations..."
                  : "Observations de l'examen de profil..."
              }
              className={`w-full rounded-xl bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 focus:bg-white ${odfTheme.focusInput} focus:ring-2 resize-none`}
            />
          </div>
        </section>
      </div>

      {/* Rangée : 3.1 Relations & Occlusion & 3.2 Espace & Encombrement côte à côte */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
        {/* 3.1 EXAMEN INTRA-ORAL / RELATIONS & OCCLUSION */}
        <section className={`rounded-2xl bg-[#ffffff] border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
          <div className="space-y-4">
            <SectionHeader
              lang={l}
              title={
                l === "ar"
                  ? "3.1 الفحص داخل الفم / العلاقات والإطباق"
                  : l === "en"
                  ? "3.1 Intra-oral Exam / Relations & Occlusion"
                  : "3.1 Examen intra-oral / Relations & Occlusion"
              }
            />

            <OdfExamenOcclusionDiagram
              lang={l}
              value={data.examenRelationsOcclusion}
              onChange={(nextOcclusion) =>
                onChange({
                  ...data,
                  examenRelationsOcclusion: nextOcclusion,
                })
              }
            />
          </div>

          <div className="pt-2.5 border-t border-slate-200/80">
            <textarea
              rows={2}
              value={data.examenRelationsOcclusion.observations || ""}
              onChange={(e) =>
                onChange({
                  ...data,
                  examenRelationsOcclusion: {
                    ...data.examenRelationsOcclusion,
                    observations: e.target.value,
                  },
                })
              }
              placeholder={
                l === "ar"
                  ? "ملاحظات العلاقات والإطباق..."
                  : l === "en"
                  ? "Relations and occlusion observations..."
                  : "Observations des relations et de l'occlusion..."
              }
              className={`w-full rounded-xl bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 focus:bg-white ${odfTheme.focusInput} focus:ring-2 resize-none`}
            />
          </div>
        </section>

        {/* 3.2 EXAMEN INTRA-ORAL / ESPACE & ENCOMBREMENT */}
        <section className={`rounded-2xl bg-[#ffffff] border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
          <div className="space-y-4">
            <SectionHeader
              lang={l}
              title={
                l === "ar"
                  ? "3.2 الفحص داخل الفم / المسافة والتزاحم"
                  : l === "en"
                  ? "3.2 Intra-oral Exam / Space & Crowding"
                  : "3.2 Examen intra-oral / Espace & Encombrement"
              }
            />

            <OdfExamenEspaceDiagram
              lang={l}
              value={data.examenEspaceEncombrement}
              onChange={(nextEspace) =>
                onChange({
                  ...data,
                  examenEspaceEncombrement: nextEspace,
                })
              }
            />
          </div>

          <div className="pt-2.5 border-t border-slate-200/80">
            <textarea
              rows={2}
              value={data.examenEspaceEncombrement.observations || ""}
              onChange={(e) =>
                onChange({
                  ...data,
                  examenEspaceEncombrement: {
                    ...data.examenEspaceEncombrement,
                    observations: e.target.value,
                  },
                })
              }
              placeholder={
                l === "ar"
                  ? "ملاحظات المسافة والتزاحم..."
                  : l === "en"
                  ? "Space and crowding observations..."
                  : "Observations sur l'espace et l'encombrement..."
              }
              className={`w-full rounded-xl bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 focus:bg-white ${odfTheme.focusInput} focus:ring-2 resize-none`}
            />
          </div>
        </section>
      </div>

      {/* 3.3 EXAMEN INTRA-ORAL / ÉTAT DENTAIRE (Odontogramme du patient) */}
      <OdfExamenEtatDentaireSection
        lang={l}
        patient={patient}
        allTreatments={allTreatments}
        value={data.examenEtatDentaire}
        defaultOpen={false}
        onChange={(examenEtatDentaire) =>
          onChange({
            ...data,
            examenEtatDentaire,
          })
        }
      />

      {/* Rangée inférieure : Antécédents Orthodontiques & Reprise de Traitement */}
      <div
        className={`grid grid-cols-1 xl:grid-cols-2 gap-4 ${
          effectiveAntecedentOpen === effectiveRepriseOpen
            ? "items-stretch"
            : "items-start"
        }`}
      >
        {/* 4. ANTÉCÉDENTS / ANTÉCÉDENT ORTHODONTIQUE */}
        <section className={`rounded-2xl bg-[#e8a1a1] border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
          {!effectiveAntecedentOpen ? (
            <button
              type="button"
              onClick={() => setIsAntecedentOpen(true)}
              className="w-full flex items-center justify-between gap-2.5 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <h3 className={`text-xs sm:text-[13px] font-black uppercase tracking-wider ${odfTheme.accentText} truncate`}>
                  {l === "ar"
                    ? "4. السوابق / السوابق التقويمية"
                    : l === "en"
                    ? "4. History / Orthodontic History"
                    : "4. Antécédents / Antécédent Orthodontique"}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                    hasAntecedentData
                      ? "bg-[#f78ea5] text-[#350512]"
                      : "bg-[#b1eace] text-[#063820]"
                  }`}
                >
                  {hasAntecedentData
                    ? l === "ar"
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
                className={`w-8 h-8 rounded-full bg-white group-hover:bg-slate-50 ${odfTheme.accentText} border border-slate-200/70 flex items-center justify-center transition-all shrink-0 shadow-sm group-hover:translate-y-0.5`}
              >
                <ChevronDown size={17} strokeWidth={2.6} />
              </span>
            </button>
          ) : (
            <>
              <div className="space-y-4">
                <SectionHeader
                  lang={l}
                  headerClassName="bg-[#ab2107]"
                  title={
                    l === "ar"
                      ? "4. السوابق / السوابق التقويمية"
                      : l === "en"
                      ? "4. History / Orthodontic History"
                      : "4. Antécédents / Antécédent Orthodontique"
                  }
                  onToggleCollapse={
                    hasAntecedentData
                      ? undefined
                      : () => setIsAntecedentOpen(false)
                  }
                />

                <div className="space-y-3">
              {/* Ligne 1 : Type d'appareil porté / Année du traitement / Arcade concernée */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <DropdownInputField
                  lang={l}
                  id="odf-antecedent-appliance"
                  label={
                    l === "ar"
                      ? "نوع الجهاز المستخدم"
                      : l === "en"
                      ? "Appliance type"
                      : "Type d'appareil porté"
                  }
                  value={antecedentData.typeAppareil}
                  options={ODF_APPLIANCE_OPTIONS}
                  tone={getApplianceTone(antecedentData.typeAppareil)}
                  placeholder={
                    l === "ar"
                      ? "مثال: موسع فكي، حاصرات..."
                      : l === "en"
                      ? "E.g.: Expander, Braces..."
                      : "Ex : Disjoncteur, Multi-attaches..."
                  }
                  onChange={(typeAppareil) =>
                    updateAntecedent({ typeAppareil })
                  }
                />

                <div className="min-w-0">
                  <label
                    htmlFor="odf-antecedent-year"
                    className={`block text-[11px] font-bold ${odfTheme.accentText} mb-1 truncate`}
                  >
                    {l === "ar"
                      ? "سنة العلاج"
                      : l === "en"
                      ? "Treatment year"
                      : "Année du traitement"}
                  </label>
                  <input
                    id="odf-antecedent-year"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={antecedentData.anneeTraitement}
                    onChange={(e) =>
                      updateAntecedent({ anneeTraitement: e.target.value })
                    }
                    placeholder={
                      l === "ar" ? "مثال: 2021" : l === "en" ? "E.g.: 2021" : "Ex : 2021"
                    }
                    className={`w-full h-11 px-3.5 rounded-xl bg-white text-sm font-bold font-mono tabular-nums text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2`}
                  />
                </div>

                <DropdownInputField
                  lang={l}
                  id="odf-antecedent-arcade"
                  label={
                    l === "ar"
                      ? "القوس المعني"
                      : l === "en"
                      ? "Target arch"
                      : "Arcade concernée"
                  }
                  value={antecedentData.arcade}
                  options={ODF_ARCADE_OPTIONS}
                  tone={getArcadeTone(antecedentData.arcade)}
                  placeholder={
                    l === "ar"
                      ? "العلوي، السفلي..."
                      : l === "en"
                      ? "Upper, Lower..."
                      : "Supérieure, Inférieure..."
                  }
                  onChange={(arcade) => updateAntecedent({ arcade })}
                />
              </div>

              {antecedentData.typeAppareil === "Autre" && (
                <div>
                  <label
                    htmlFor="odf-antecedent-appliance-custom"
                    className={`block text-[11px] font-bold ${odfTheme.accentText} mb-1`}
                  >
                    {l === "ar"
                      ? "حدد نوع الجهاز"
                      : l === "en"
                      ? "Specify appliance type"
                      : "Préciser le type d'appareil"}
                  </label>
                  <input
                    id="odf-antecedent-appliance-custom"
                    type="text"
                    value={antecedentData.typeAppareilAutre || ""}
                    onChange={(e) =>
                      updateAntecedent({
                        typeAppareilAutre: e.target.value,
                      })
                    }
                    placeholder={
                      l === "ar"
                        ? "مثال: Quad-helix، قوس لساني، جهاز مخصص..."
                        : l === "en"
                        ? "E.g.: Quad-helix, lingual arch, custom appliance..."
                        : "Ex : Quad-helix, arc lingual, appareil sur mesure..."
                    }
                    className={`w-full h-10 px-3.5 rounded-xl bg-white text-xs font-semibold text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2`}
                  />
                </div>
              )}

              {/* Ligne 2 : Extractions effectuées / Actes ODF réalisés */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DropdownInputField
                  lang={l}
                  id="odf-antecedent-extractions"
                  label={
                    l === "ar"
                      ? "عمليات قلع سابقة"
                      : l === "en"
                      ? "Prior extractions"
                      : "Extractions antérieures"
                  }
                  value={antecedentData.extractionsEffectuees}
                  options={["Non", "Oui"]}
                  tone={getExtractionsTone(antecedentData.extractionsEffectuees)}
                  placeholder={
                    l === "ar"
                      ? "نعم / لا أو حدد..."
                      : l === "en"
                      ? "Yes / No or specify..."
                      : "Oui / Non ou préciser..."
                  }
                  onChange={(extractionsEffectuees) => {
                    updateAntecedent({ extractionsEffectuees });
                    if (extractionsEffectuees.trim().toLowerCase() === "oui") {
                      setIsExtractedTeethPickerOpen(true);
                    }
                  }}
                />

                <div className="min-w-0">
                  <label
                    htmlFor="odf-antecedent-actes"
                    className={`block text-[11px] font-bold ${odfTheme.accentText} mb-1 truncate`}
                  >
                    {l === "ar"
                      ? "أعمال / إجراءات تقويمية سابقة"
                      : l === "en"
                      ? "Previous orthodontic procedures"
                      : "Travaux / actes ODF antérieurs"}
                  </label>
                  <input
                    id="odf-antecedent-actes"
                    type="text"
                    value={antecedentData.actesRealises}
                    onChange={(e) =>
                      updateAntecedent({ actesRealises: e.target.value })
                    }
                    placeholder={
                      l === "ar"
                        ? "مثال: تسوية، توسيع، تثبيت..."
                        : l === "en"
                        ? "E.g.: Leveling, expansion, retention..."
                        : "Ex : Nivellement, disjonction, contention..."
                    }
                    className={`w-full h-11 px-3.5 rounded-xl bg-white text-xs font-semibold text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2`}
                  />
                </div>
              </div>

              {/* Ligne 3 : Dents extraites pour l'appareil antérieur */}
              {((antecedentData.extractionsEffectuees.trim() !== "" &&
                antecedentData.extractionsEffectuees.trim().toLowerCase() !==
                  "non") ||
                Boolean(antecedentData.dentsExtraites.trim()) ||
                isExtractedTeethPickerOpen) && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="odf-antecedent-extracted-teeth"
                          className={`block text-[11px] font-bold ${odfTheme.accentText} truncate`}
                        >
                          {l === "ar"
                            ? "الأسنان المقلوعة للجهاز السابق (رقم FDI)"
                            : l === "en"
                            ? "Teeth extracted for prior appliance (FDI)"
                            : "Dents extraites pour l'appareil antérieur (N° FDI)"}
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setIsExtractedTeethPickerOpen((prev) => !prev)
                          }
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap ${
                            isExtractedTeethPickerOpen
                              ? `${odfTheme.solidBg} text-white border-transparent`
                              : `bg-white ${odfTheme.accentText} ${odfTheme.subBorder} hover:bg-slate-50`
                          }`}
                        >
                          {isExtractedTeethPickerOpen
                            ? l === "ar"
                              ? "إغلاق المخطط"
                              : l === "en"
                              ? "Close chart"
                              : "Fermer schéma"
                            : l === "ar"
                            ? "اختيار الأسنان"
                            : l === "en"
                            ? "Select teeth"
                            : "Sélectionner les dents"}
                        </button>
                      </div>

                      <input
                        id="odf-antecedent-extracted-teeth"
                        type="text"
                        dir="ltr"
                        value={antecedentData.dentsExtraites}
                        onChange={(e) =>
                          updateAntecedent({
                            dentsExtraites: e.target.value,
                            extractionsEffectuees: e.target.value.trim()
                              ? "Oui"
                              : antecedentData.extractionsEffectuees,
                          })
                        }
                        placeholder={
                          l === "ar"
                            ? "مثال: 14، 24، 34، 44 (أو انقر على اختيار الأسنان)"
                            : l === "en"
                            ? "E.g.: 14, 24, 34, 44 (or click Select teeth)"
                            : "Ex : 14, 24, 34, 44 (ou cliquer sur Sélectionner les dents)"
                        }
                        className={`w-full h-11 px-3.5 rounded-xl bg-white text-sm font-bold font-mono tabular-nums text-slate-800 placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-slate-400 outline-none border border-white ${odfTheme.focusInput} focus:ring-2`}
                      />

                {isExtractedTeethPickerOpen && (
                  <div
                    dir="ltr"
                    className={`p-2.5 rounded-xl bg-white/95 border ${odfTheme.subBorder} space-y-2 shadow-sm`}
                  >
                    <div className="space-y-1">
                      <div
                        dir={isRtl ? "rtl" : "ltr"}
                        className="text-[10px] font-black uppercase tracking-wider text-slate-500"
                      >
                        {l === "ar"
                          ? "القوس العلوي"
                          : l === "en"
                          ? "Upper arch"
                          : "Arcade supérieure"}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-1.5 items-center">
                        <div className="grid grid-cols-8 gap-1">
                          {FDI_UPPER_TEETH.slice(0, 8).map((tooth) => {
                            const active =
                              selectedExtractedTeethList.includes(tooth);
                            return (
                              <button
                                key={tooth}
                                type="button"
                                onClick={() => toggleExtractedTooth(tooth)}
                                className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                  active
                                    ? "bg-rose-600 text-white border-rose-600"
                                    : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                }`}
                              >
                                {tooth}
                              </button>
                            );
                          })}
                        </div>
                        <div className="hidden sm:block w-px h-6 bg-slate-300" />
                        <div className="grid grid-cols-8 gap-1">
                          {FDI_UPPER_TEETH.slice(8).map((tooth) => {
                            const active =
                              selectedExtractedTeethList.includes(tooth);
                            return (
                              <button
                                key={tooth}
                                type="button"
                                onClick={() => toggleExtractedTooth(tooth)}
                                className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                  active
                                    ? "bg-rose-600 text-white border-rose-600"
                                    : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                }`}
                              >
                                {tooth}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div
                        dir={isRtl ? "rtl" : "ltr"}
                        className="text-[10px] font-black uppercase tracking-wider text-slate-500"
                      >
                        {l === "ar"
                          ? "القوس السفلي"
                          : l === "en"
                          ? "Lower arch"
                          : "Arcade inférieure"}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-1.5 items-center">
                        <div className="grid grid-cols-8 gap-1">
                          {FDI_LOWER_TEETH.slice(0, 8).map((tooth) => {
                            const active =
                              selectedExtractedTeethList.includes(tooth);
                            return (
                              <button
                                key={tooth}
                                type="button"
                                onClick={() => toggleExtractedTooth(tooth)}
                                className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                  active
                                    ? "bg-rose-600 text-white border-rose-600"
                                    : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                }`}
                              >
                                {tooth}
                              </button>
                            );
                          })}
                        </div>
                        <div className="hidden sm:block w-px h-6 bg-slate-300" />
                        <div className="grid grid-cols-8 gap-1">
                          {FDI_LOWER_TEETH.slice(8).map((tooth) => {
                            const active =
                              selectedExtractedTeethList.includes(tooth);
                            return (
                              <button
                                key={tooth}
                                type="button"
                                onClick={() => toggleExtractedTooth(tooth)}
                                className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                  active
                                    ? "bg-rose-600 text-white border-rose-600"
                                    : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                }`}
                              >
                                {tooth}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                    </div>
                  )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/70">
            <textarea
              rows={2}
              value={antecedentData.observations || ""}
              onChange={(e) =>
                updateAntecedent({ observations: e.target.value })
              }
              placeholder={
                l === "ar"
                  ? "ملاحظات حول السوابق التقويمية..."
                  : l === "en"
                  ? "Observations on orthodontic history..."
                  : "Observations sur les antécédents orthodontiques..."
              }
              className={`w-full rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2 resize-none`}
            />
          </div>
            </>
          )}
            </section>

          {/* 5. REPRISE DE TRAITEMENT */}
            <section className={`rounded-2xl bg-[#e8a1a1] border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md space-y-4 flex flex-col justify-between`}>
          {!effectiveRepriseOpen ? (
            <button
              type="button"
              onClick={() => setIsRepriseOpen(true)}
              className="w-full flex items-center justify-between gap-2.5 text-left cursor-pointer group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <h3 className={`text-xs sm:text-[13px] font-black uppercase tracking-wider ${odfTheme.accentText} truncate`}>
                  {l === "ar"
                    ? "5. استئناف العلاج"
                    : l === "en"
                    ? "5. Treatment Resumption"
                    : "5. Reprise de Traitement"}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${
                    hasRepriseData
                      ? "bg-[#f78ea5] text-[#350512]"
                      : "bg-[#b1eace] text-[#063820]"
                  }`}
                >
                  {hasRepriseData ? getOdfTerm("Oui", l) : getOdfTerm("Non", l)}
                </span>
              </div>

              <span
                aria-label="Ouvrir"
                title="Ouvrir"
                className={`w-8 h-8 rounded-full bg-white group-hover:bg-slate-50 ${odfTheme.accentText} border border-slate-200/70 flex items-center justify-center transition-all shrink-0 shadow-sm group-hover:translate-y-0.5`}
              >
                <ChevronDown size={17} strokeWidth={2.6} />
              </span>
            </button>
          ) : (
            <>
              <div className="space-y-4">
                <SectionHeader
                  lang={l}
                  headerClassName="bg-[#ab2107]"
                  title={
                    l === "ar"
                      ? "5. استئناف العلاج"
                      : l === "en"
                      ? "5. Treatment Resumption"
                      : "5. Reprise de Traitement"
                  }
                  onToggleCollapse={
                    hasRepriseData ? undefined : () => setIsRepriseOpen(false)
                  }
                />

                <div className="space-y-3">
              {/* Ligne 1 : Appareil déjà posé / Type d'appareil */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <DropdownInputField
                  lang={l}
                  id="odf-reprise-appareil-pose"
                  label={
                    l === "ar"
                      ? "جهاز مركب مسبقاً"
                      : l === "en"
                      ? "Appliance already placed"
                      : "Appareil déjà posé"
                  }
                  value={repriseData.appareilDejaPose}
                  options={["Non", "Oui"]}
                  tone={getOuiWarnTone(repriseData.appareilDejaPose)}
                  placeholder={
                    l === "ar"
                      ? "نعم / لا أو حدد..."
                      : l === "en"
                      ? "Yes / No or specify..."
                      : "Oui / Non ou préciser..."
                  }
                  onChange={(appareilDejaPose) =>
                    updateReprise({ appareilDejaPose })
                  }
                />

                <DropdownInputField
                  lang={l}
                  id="odf-reprise-appliance"
                  label={
                    l === "ar"
                      ? "نوع الجهاز"
                      : l === "en"
                      ? "Appliance type"
                      : "Type d'appareil"
                  }
                  value={repriseData.typeAppareil}
                  options={ODF_APPLIANCE_OPTIONS}
                  tone={getApplianceTone(repriseData.typeAppareil)}
                  disabled={!isAppareilDejaPoseOui}
                  placeholder={
                    l === "ar"
                      ? "مثال: حاصرات ثابتة، قوالب شفافة..."
                      : l === "en"
                      ? "E.g.: Braces, Clear aligners..."
                      : "Ex : Multi-attaches, Aligneurs..."
                  }
                  onChange={(typeAppareil) => updateReprise({ typeAppareil })}
                />
              </div>

              {/* Ligne 2 : Arcade concernée / Année de pose / Extractions antérieures */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <DropdownInputField
                  lang={l}
                  id="odf-reprise-arcade"
                  label={
                    l === "ar"
                      ? "القوس المعني"
                      : l === "en"
                      ? "Target arch"
                      : "Arcade concernée"
                  }
                  value={repriseData.arcade}
                  options={ODF_ARCADE_OPTIONS}
                  tone={getArcadeTone(repriseData.arcade)}
                  disabled={!isAppareilDejaPoseOui}
                  placeholder={
                    l === "ar"
                      ? "العلوي، السفلي..."
                      : l === "en"
                      ? "Upper, Lower..."
                      : "Supérieure, Inférieure..."
                  }
                  onChange={(arcade) => updateReprise({ arcade })}
                />

                <div className="min-w-0">
                  <label
                    htmlFor="odf-reprise-year"
                    className={`block text-[11px] font-bold ${odfTheme.accentText} mb-1 truncate`}
                  >
                    {l === "ar"
                      ? "سنة التركيب"
                      : l === "en"
                      ? "Year placed"
                      : "Année de pose"}
                  </label>
                  <input
                    id="odf-reprise-year"
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    disabled={!isAppareilDejaPoseOui}
                    value={repriseData.anneeDebut}
                    onChange={(e) =>
                      updateReprise({ anneeDebut: e.target.value })
                    }
                    placeholder={
                      l === "ar" ? "مثال: 2024" : l === "en" ? "E.g.: 2024" : "Ex : 2024"
                    }
                    className={`w-full h-11 px-3.5 rounded-xl bg-white text-sm font-bold font-mono tabular-nums text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-65 disabled:cursor-not-allowed`}
                  />
                </div>

                <DropdownInputField
                  lang={l}
                  id="odf-reprise-extractions"
                  label={
                    l === "ar"
                      ? "عمليات قلع سابقة"
                      : l === "en"
                      ? "Prior extractions"
                      : "Extractions antérieures"
                  }
                  value={repriseData.extractionsEffectuees || "Non"}
                  options={["Non", "Oui"]}
                  tone={getExtractionsTone(
                    repriseData.extractionsEffectuees || "Non"
                  )}
                  disabled={!isAppareilDejaPoseOui}
                  placeholder={
                    l === "ar"
                      ? "نعم / لا أو حدد..."
                      : l === "en"
                      ? "Yes / No or specify..."
                      : "Oui / Non ou préciser..."
                  }
                  onChange={(extractionsEffectuees) => {
                    updateReprise({ extractionsEffectuees });
                    if (extractionsEffectuees.trim().toLowerCase() === "oui") {
                      setIsRepriseExtractedTeethPickerOpen(true);
                    }
                  }}
                />
              </div>

              {(((repriseData.extractionsEffectuees || "").trim() !== "" &&
                (repriseData.extractionsEffectuees || "")
                  .trim()
                  .toLowerCase() !== "non") ||
                Boolean(repriseData.dentsExtraites?.trim()) ||
                isRepriseExtractedTeethPickerOpen) && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="odf-reprise-extracted-teeth"
                      className={`block text-[11px] font-bold ${odfTheme.accentText} truncate`}
                    >
                      {l === "ar"
                        ? "الأسنان المقلوعة سابقاً (رقم FDI)"
                        : l === "en"
                        ? "Previously extracted teeth (FDI)"
                        : "Dents extraites antérieurement (N° FDI)"}
                    </label>
                    <button
                      type="button"
                      disabled={!isAppareilDejaPoseOui}
                      onClick={() =>
                        setIsRepriseExtractedTeethPickerOpen((prev) => !prev)
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-colors whitespace-nowrap ${
                        !isAppareilDejaPoseOui
                          ? "bg-slate-100 text-slate-400 border-slate-200 opacity-65 cursor-not-allowed"
                          : isRepriseExtractedTeethPickerOpen
                          ? `${odfTheme.solidBg} text-white border-transparent cursor-pointer`
                          : `bg-white ${odfTheme.accentText} ${odfTheme.subBorder} hover:bg-slate-50 cursor-pointer`
                      }`}
                    >
                      {isRepriseExtractedTeethPickerOpen
                        ? l === "ar"
                          ? "إغلاق المخطط"
                          : l === "en"
                          ? "Close chart"
                          : "Fermer schéma"
                        : l === "ar"
                        ? "اختيار الأسنان"
                        : l === "en"
                        ? "Select teeth"
                        : "Sélectionner les dents"}
                    </button>
                  </div>

                  <input
                    id="odf-reprise-extracted-teeth"
                    type="text"
                    dir="ltr"
                    disabled={!isAppareilDejaPoseOui}
                    value={repriseData.dentsExtraites || ""}
                    onChange={(e) =>
                      updateReprise({
                        dentsExtraites: e.target.value,
                        extractionsEffectuees: e.target.value.trim()
                          ? "Oui"
                          : repriseData.extractionsEffectuees,
                      })
                    }
                    placeholder={
                      l === "ar"
                        ? "مثال: 14، 24، 34، 44 (أو انقر على اختيار الأسنان)"
                        : l === "en"
                        ? "E.g.: 14, 24, 34, 44 (or click Select teeth)"
                        : "Ex : 14, 24, 34, 44 (ou cliquer sur Sélectionner les dents)"
                    }
                    className={`w-full h-11 px-3.5 rounded-xl bg-white text-sm font-bold font-mono tabular-nums text-slate-800 placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-65 disabled:cursor-not-allowed`}
                  />

                  {isRepriseExtractedTeethPickerOpen && isAppareilDejaPoseOui && (
                    <div
                      dir="ltr"
                      className={`p-2.5 rounded-xl bg-white/95 border ${odfTheme.subBorder} space-y-2 shadow-sm`}
                    >
                      <div className="space-y-1">
                        <div
                          dir={isRtl ? "rtl" : "ltr"}
                          className="text-[10px] font-black uppercase tracking-wider text-slate-500"
                        >
                          {l === "ar"
                            ? "القوس العلوي"
                            : l === "en"
                            ? "Upper arch"
                            : "Arcade supérieure"}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-1.5 items-center">
                          <div className="grid grid-cols-8 gap-1">
                            {FDI_UPPER_TEETH.slice(0, 8).map((tooth) => {
                              const active =
                                selectedRepriseExtractedTeethList.includes(
                                  tooth
                                );
                              return (
                                <button
                                  key={`reprise-up-l-${tooth}`}
                                  type="button"
                                  onClick={() =>
                                    toggleRepriseExtractedTooth(tooth)
                                  }
                                  className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                    active
                                      ? "bg-rose-600 text-white border-rose-600"
                                      : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                  }`}
                                >
                                  {tooth}
                                </button>
                              );
                            })}
                          </div>
                          <div className="hidden sm:block w-px h-6 bg-slate-300" />
                          <div className="grid grid-cols-8 gap-1">
                            {FDI_UPPER_TEETH.slice(8).map((tooth) => {
                              const active =
                                selectedRepriseExtractedTeethList.includes(
                                  tooth
                                );
                              return (
                                <button
                                  key={`reprise-up-r-${tooth}`}
                                  type="button"
                                  onClick={() =>
                                    toggleRepriseExtractedTooth(tooth)
                                  }
                                  className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                    active
                                      ? "bg-rose-600 text-white border-rose-600"
                                      : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                  }`}
                                >
                                  {tooth}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div
                          dir={isRtl ? "rtl" : "ltr"}
                          className="text-[10px] font-black uppercase tracking-wider text-slate-500"
                        >
                          {l === "ar"
                            ? "القوس السفلي"
                            : l === "en"
                            ? "Lower arch"
                            : "Arcade inférieure"}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-1.5 items-center">
                          <div className="grid grid-cols-8 gap-1">
                            {FDI_LOWER_TEETH.slice(0, 8).map((tooth) => {
                              const active =
                                selectedRepriseExtractedTeethList.includes(
                                  tooth
                                );
                              return (
                                <button
                                  key={`reprise-low-l-${tooth}`}
                                  type="button"
                                  onClick={() =>
                                    toggleRepriseExtractedTooth(tooth)
                                  }
                                  className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                    active
                                      ? "bg-rose-600 text-white border-rose-600"
                                      : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                  }`}
                                >
                                  {tooth}
                                </button>
                              );
                            })}
                          </div>
                          <div className="hidden sm:block w-px h-6 bg-slate-300" />
                          <div className="grid grid-cols-8 gap-1">
                            {FDI_LOWER_TEETH.slice(8).map((tooth) => {
                              const active =
                                selectedRepriseExtractedTeethList.includes(
                                  tooth
                                );
                              return (
                                <button
                                  key={`reprise-low-r-${tooth}`}
                                  type="button"
                                  onClick={() =>
                                    toggleRepriseExtractedTooth(tooth)
                                  }
                                  className={`h-7 rounded-md text-[11px] font-mono font-bold tabular-nums border transition-colors cursor-pointer ${
                                    active
                                      ? "bg-rose-600 text-white border-rose-600"
                                      : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                                  }`}
                                >
                                  {tooth}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {repriseData.typeAppareil === "Autre" && (
                <div>
                  <label
                    htmlFor="odf-reprise-appliance-custom"
                    className={`block text-[11px] font-bold ${odfTheme.accentText} mb-1`}
                  >
                    {l === "ar"
                      ? "حدد نوع الجهاز"
                      : l === "en"
                      ? "Specify appliance type"
                      : "Préciser le type d'appareil"}
                  </label>
                  <input
                    id="odf-reprise-appliance-custom"
                    type="text"
                    disabled={!isAppareilDejaPoseOui}
                    value={repriseData.typeAppareilAutre || ""}
                    onChange={(e) =>
                      updateReprise({ typeAppareilAutre: e.target.value })
                    }
                    placeholder={
                      l === "ar"
                        ? "مثال: جهاز لساني، مبعد..."
                        : l === "en"
                        ? "E.g.: Lingual appliance, distalizer..."
                        : "Ex : Appareil lingual, distaliseur..."
                    }
                    className={`w-full h-10 px-3.5 rounded-xl bg-white text-xs font-semibold text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-65 disabled:cursor-not-allowed`}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200/70">
            <textarea
              rows={2}
              disabled={!isAppareilDejaPoseOui}
              value={repriseData.observations || ""}
              onChange={(e) =>
                updateReprise({ observations: e.target.value })
              }
              placeholder={
                l === "ar"
                  ? "ملاحظات حول استئناف العلاج (حالة الجهاز، المرحلة الحالية...)..."
                  : l === "en"
                  ? "Observations on treatment resumption (appliance condition, current stage...)..."
                  : "Observations sur la reprise de traitement (état de l'appareil, étape en cours...)..."
              }
              className={`w-full rounded-xl bg-white px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 ${odfTheme.focusInput} focus:ring-2 resize-none disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-65 disabled:cursor-not-allowed`}
            />
          </div>
            </>
          )}
            </section>
        </div>

      <OdfPatientMediaSection
        lang={l}
        patient={patient}
        allTreatments={allTreatments}
        storage={storage}
      />

      {/* 9. PLAN DE TRAITEMENT & 10. DURÉE DE TRAITEMENT ET PRIX */}
      {(() => {
        const rawPlan = data.planDeTraitement;
        const dureeUnite: "Mois" | "Séances" =
          rawPlan?.dureeUnite === "Séances" ? "Séances" : "Mois";
        const legacyVal = rawPlan?.dureeValeur || "";
        const dureeMoisVal =
          rawPlan?.dureeMois !== undefined
            ? rawPlan.dureeMois
            : dureeUnite === "Mois"
            ? legacyVal
            : "";
        const dureeSeancesVal =
          rawPlan?.dureeSeances !== undefined
            ? rawPlan.dureeSeances
            : dureeUnite === "Séances"
            ? legacyVal
            : "";
        const activeDureeVal =
          dureeUnite === "Séances" ? dureeSeancesVal : dureeMoisVal;

        const planData: ODFPlanTraitement = {
          ...DEFAULT_PLAN_TRAITEMENT,
          ...(rawPlan || {}),
          dureeUnite,
          dureeMois: dureeMoisVal,
          dureeSeances: dureeSeancesVal,
          dureeValeur: activeDureeVal,
        };
        const updatePlan = (patch: Partial<ODFPlanTraitement>) => {
          onChange({
            ...data,
            planDeTraitement: {
              ...planData,
              ...patch,
            },
          });
        };
        const trimmedMois = dureeMoisVal.trim();
        const trimmedSeances = dureeSeancesVal.trim();
        const trimmedPrix = (planData.prixTotal || "").trim();
        const parsedPrix = Number(trimmedPrix.replace(/\s+/g, ""));
        const unitLabel =
          planData.dureeUnite === "Séances"
            ? l === "ar"
              ? "حصص"
              : l === "en"
              ? "sessions"
              : "séances"
            : l === "ar"
            ? "أشهر"
            : l === "en"
            ? "months"
            : "mois";
        const moisUnitLabel =
          l === "ar" ? "أشهر" : l === "en" ? "months" : "mois";
        const seancesUnitLabel =
          l === "ar" ? "حصص" : l === "en" ? "sessions" : "séances";
        const durationParts = [
          trimmedMois ? `${trimmedMois} ${moisUnitLabel}` : "",
          trimmedSeances ? `${trimmedSeances} ${seancesUnitLabel}` : "",
        ].filter(Boolean);

        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* 9. PLAN DE TRAITEMENT */}
            <section className={`lg:col-span-7 xl:col-span-8 rounded-2xl bg-white border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md flex flex-col space-y-4`}>
              <div className={`-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-3 rounded-t-[15px] ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex items-center justify-between gap-2`}>
                <div className="flex items-center gap-2 min-w-0">
                  <ClipboardList size={17} className={`${odfTheme.accentIcon} shrink-0`} />
                  <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                    {l === "ar"
                      ? "9. خطة العلاج"
                      : l === "en"
                      ? "9. Treatment Plan"
                      : "9. Plan de Traitement"}
                  </h3>
                </div>
              </div>

              <div className="flex-1 flex flex-col space-y-1.5">
                <label
                  htmlFor="odf-plan-traitement-text"
                  className={`block text-[11px] font-bold uppercase tracking-wider ${odfTheme.accentText}`}
                >
                  {l === "ar"
                    ? "خطة العلاج"
                    : l === "en"
                    ? "Treatment plan"
                    : "Plan de traitement"}
                </label>
                <textarea
                  id="odf-plan-traitement-text"
                  rows={5}
                  value={planData.planText}
                  onChange={(e) => updatePlan({ planText: e.target.value })}
                  placeholder={
                    l === "ar"
                      ? "وصف مراحل وأهداف خطة العلاج (القلع، الأجهزة، الارتكاز، التسوية، الإنهاء، التثبيت...)..."
                      : l === "en"
                      ? "Describe treatment plan steps and objectives (extractions, appliance, anchorage, leveling, finishing, retention...)..."
                      : "Décrire les étapes et objectifs du plan de traitement (extractions, appareillage, ancrage, nivellement, finitions, contention...)"
                  }
                  className={`w-full flex-1 rounded-xl bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-800 placeholder:text-slate-400 placeholder:text-xs outline-none border-[1.5px] border-slate-200 focus:bg-white ${odfTheme.focusInput} focus:ring-2 resize-y`}
                />
              </div>
            </section>

            {/* 10. DURÉE DE TRAITEMENT ET PRIX */}
            <section className={`lg:col-span-5 xl:col-span-4 rounded-2xl bg-white border ${odfTheme.cardBorder} p-4 sm:p-5 shadow-md flex flex-col justify-between space-y-4`}>
              <div className={`-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-3 rounded-t-[15px] ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex items-center justify-between gap-2`}>
                <div className="flex items-center gap-2 min-w-0">
                  <Clock size={17} className={`${odfTheme.accentIcon} shrink-0`} />
                  <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                    10. Durée de traitement et prix
                  </h3>
                </div>
              </div>

              <div className="flex-1 flex flex-col justify-between space-y-3.5">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-bold uppercase tracking-wider ${odfTheme.accentText}`}>
                      Durée prévue du traitement
                    </span>
                    {durationParts.length > 0 && (
                      <span className={`px-2 py-0.5 rounded-full ${odfTheme.softBg} border ${odfTheme.subBorder} ${odfTheme.accentText} text-[10px] font-black tabular-nums shrink-0`}>
                        {durationParts.join(" · ")}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
                    {(["Mois", "Séances"] as const).map((unit) => {
                      const active = planData.dureeUnite === unit;
                      return (
                        <button
                          key={unit}
                          type="button"
                          onClick={() =>
                            updatePlan({
                              dureeUnite: unit,
                              dureeMois: dureeMoisVal,
                              dureeSeances: dureeSeancesVal,
                              dureeValeur:
                                unit === "Séances" ? dureeSeancesVal : dureeMoisVal,
                            })
                          }
                          className={`h-8 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                            active
                              ? `${odfTheme.solidBg} text-white shadow-xs`
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {getOdfTerm(unit, l)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="odf-plan-duree-valeur"
                      className="block text-[11px] font-semibold text-slate-600"
                    >
                      {planData.dureeUnite === "Séances"
                        ? l === "ar"
                          ? "عدد الحصص المتوقع"
                          : l === "en"
                          ? "Estimated number of sessions"
                          : "Nombre de séances estimé"
                        : l === "ar"
                        ? "عدد الأشهر المتوقع"
                        : l === "en"
                        ? "Estimated number of months"
                        : "Nombre de mois estimé"}
                    </label>
                    <div className="relative flex items-center" dir="ltr">
                      <input
                        id="odf-plan-duree-valeur"
                        type="text"
                        inputMode="numeric"
                        value={activeDureeVal}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (planData.dureeUnite === "Séances") {
                            updatePlan({
                              dureeSeances: val,
                              dureeMois: dureeMoisVal,
                              dureeValeur: val,
                            });
                          } else {
                            updatePlan({
                              dureeMois: val,
                              dureeSeances: dureeSeancesVal,
                              dureeValeur: val,
                            });
                          }
                        }}
                        placeholder={
                          planData.dureeUnite === "Séances"
                            ? l === "ar"
                              ? "مثال: 12"
                              : l === "en"
                              ? "E.g.: 12"
                              : "Ex : 12"
                            : l === "ar"
                            ? "مثال: 18"
                            : l === "en"
                            ? "E.g.: 18"
                            : "Ex : 18"
                        }
                        className={`w-full h-11 pl-3.5 pr-20 rounded-xl bg-slate-50/70 text-sm font-black font-mono tabular-nums ${odfTheme.accentText} placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 focus:bg-white ${odfTheme.focusInput} focus:ring-2`}
                      />
                      <span className="absolute right-3 text-xs font-black uppercase tracking-wider text-slate-400 pointer-events-none">
                        {unitLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-slate-200/80">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="odf-plan-prix-total"
                      className={`block text-[11px] font-bold uppercase tracking-wider ${odfTheme.accentText}`}
                    >
                      Prix total du traitement
                    </label>
                    {Number.isFinite(parsedPrix) && parsedPrix > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black tabular-nums shrink-0">
                        {parsedPrix.toLocaleString("fr-FR")} {currency}
                      </span>
                    )}
                  </div>
                  <div className="relative flex items-center" dir="ltr">
                    <input
                      id="odf-plan-prix-total"
                      type="text"
                      inputMode="numeric"
                      value={planData.prixTotal || ""}
                      onChange={(e) =>
                        updatePlan({
                          prixTotal: e.target.value.replace(/[^0-9]/g, ""),
                        })
                      }
                      placeholder="Ex : 60000"
                      className={`w-full h-11 pl-3.5 pr-12 rounded-xl bg-slate-50/70 text-sm font-black font-mono tabular-nums text-emerald-800 placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-slate-400 outline-none border-[1.5px] border-slate-200 focus:bg-white ${odfTheme.focusInput} focus:ring-2`}
                    />
                    <span className="absolute right-3 text-xs font-black tracking-wider text-slate-400 pointer-events-none">
                      {currency}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        );
      })()}

      <OdfCephalometrieSection
        lang={l}
        patient={patient}
        value={data.cephalometrie}
        storage={storage}
        isAnalyseOpen={isAnalyseOpen}
        onAnalyseOpenChange={onAnalyseOpenChange}
        onChange={(cephalometrie) =>
          onChange({
            ...data,
            cephalometrie,
          })
        }
      />

      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={() => setIsResetConfirmOpen(true)}
          title="Réinitialiser le dossier orthodontique"
          aria-label="Réinitialiser le dossier orthodontique"
          className={`h-9 px-3.5 rounded-xl bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border ${odfTheme.cardBorder} hover:border-rose-300 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98] shadow-sm`}
        >
          <RotateCcw size={14} strokeWidth={2.5} />
          <span>Réinitialiser le dossier</span>
        </button>
      </div>

      <ConfirmDialog
        isOpen={isResetConfirmOpen}
        title="Réinitialiser le dossier ?"
        message="Toutes les informations du bilan orthodontique (motif, hygiène, examens, antécédents, céphalométrie et plan de traitement) seront remises à zéro. Les séances enregistrées seront conservées."
        onConfirm={() => {
          setIsResetConfirmOpen(false);
          setIsAntecedentOpen(false);
          setIsRepriseOpen(false);
          setIsExtractedTeethPickerOpen(false);
          setIsRepriseExtractedTeethPickerOpen(false);
          onChange(
            mergeWithDefaultOdfDossier({
              seances: Array.isArray(data.seances) ? data.seances : [],
            })
          );
        }}
        onCancel={() => setIsResetConfirmOpen(false)}
        type="danger"
        lang="fr"
      />
    </div>
  );
};

export default PatientOrthodontieDossierMalade;
