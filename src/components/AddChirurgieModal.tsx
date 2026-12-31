import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useId } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Calendar,
  AlertCircle,
  Check,
  Stethoscope,
  Trash2,
  LayoutGrid,
  Plus,
  ArrowLeft,
  RotateCcw,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronLeft,
  Lock,
} from "lucide-react";
import { Treatment, Patient } from "../types";
import {
  getPatientCreditSummary,
  getPatientToothStates,
  isSoinTreatment,
  isVersementTreatment,
  normalizeToothKeys,
  getOtherDoctorDisplayName,
  resolvePerformingDoctor,
  shouldPromptPerformingDoctor,
} from "../logic";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { getCurrencySymbol } from "../lib/currencies";
import { DEFAULT_QUICK_PRICES } from "../constants";
import { getClinicalActLabel } from "../lib/translations";
import {
  getActCategorySegmentClass,
  getQuickTariffButtonClass,
} from "../lib/actModalColorScheme";
import {
  AUTRE_MATERIAU_ACT_NAME,
  CoiffageKind,
  QUICK_ACTS_UPDATED_EVENT,
  extractCoiffageMaterialLabel,
  extractCustomMaterialLabel,
  formatCoiffageActName,
  formatCustomMaterialActName,
  getCoiffageCanonicalName,
  getCoiffageKind,
  isCoiffageActName,
  isCuretagePansementActName,
  isCustomMaterialActName,
  inferMissingBaseActNames,
  isProtectedQuickActName,
  migrateSoinDentaireActsOrderAndEntries,
  resolveActIconAndLockKey,
  resolveExplicitClinicalCategory,
  resolveModalActCategory,
} from "../lib/quickActsConfig";
import {
  applyExclusiveCoiffageSelection,
  applyExclusiveCrownSelection,
  applyExclusiveEndoCanalStageSelection,
  applyExclusiveOnlayOverlaySelection,
  applyExclusiveTenonSelection,
  buildCouronneDisplayEntries,
  buildReconstructionDisplayEntries,
  extractCustomDefinitiveCrownLabel,
  formatCustomDefinitiveCrownActName,
  isCouronneProvisoireActName,
  isCustomDefinitiveCrownActName,
  isEndoCanalStageActName,
  isOnlayOrOverlayActName,
  isSingleToothCrownActName,
  isTenonActName,
  parseJoinedClinicalActs,
} from "../lib/couronneActsGrouping";
import { resolvePriceOnActSelection } from "../lib/actPriceResolution";
import {
  findActSiblingTreatments,
  resolveActSharedGroupId,
  computeToothStatesAfterMove,
} from "../lib/actToothSync";
import ConfirmDialog from "./ui/ConfirmDialog";
import PerformingDoctorSelector, {
  SelectedPerformingDoctor,
} from "./PerformingDoctorSelector";
import {
  AnatomicalToothSvg,
  hasActOdontogramShapeIcon,
  renderActShapeIcon,
} from "./dossier/AnatomicalToothSvg";
import { buildLiveToothPreviewProps } from "../lib/toothPreviewProps";
import { playOptionClickSound } from "../lib/audio";
import {
  isImplantContext,
  parseSelectedTeeth,
  selectToothForPicker,
  shouldClosePickerOnToothClick,
  detectDentitionType,
  replaceEmbeddedToothNumber,
  formatImplantTeethButtonLabel,
  collectImplantTeethSet,
  collectCrownOnImplantTeethSet,
} from "../lib/implantOdontogramHelper";
import {
  IMPLANT_ALL_ACTS,
  IMPLANT_CHIRURGIE_ACT_NAMES,
  IMPLANT_COURONNE_ACT_NAMES,
  isImplantModalContext,
  classifyImplantActIconKind,
} from "../lib/implantActs";
import {
  PROTHESE_PARTIELLE_ALL_ACTS,
  PROTHESE_PARTIELLE_MAIN_ACT_NAMES,
  BRIDGE_ALL_ACTS,
  BRIDGE_MAIN_ACT_NAMES,
  isProthesePartielleModalContext,
  isBridgeModalContext,
} from "../lib/protheseSubTypeActs";
import {
  resolveProchainRdvActeOptions,
  resolveProchainRdvPlaceholder,
} from "../lib/prochainRdvOptions";
import {
  PROTHESE_ACTS_UPDATED_EVENT,
  ProtheseActGroup,
  ProtheseSubTypeActsMap,
  loadProtheseSubTypeActsMap,
} from "../lib/protheseActsConfig";
import {
  ESTHETIQUE_ACTS_UPDATED_EVENT,
  ESTHETIQUE_SUBTYPE_ACTS,
  ESTHETIQUE_SUBTYPE_KEYS,
  EsthetiqueSubTypeActsMap,
  EsthetiqueSubTypeKey,
  loadEsthetiqueSubTypeActsMap,
} from "../lib/esthetiqueActsConfig";

// Quadrants FDI dentaires
const QUADRANT_1 = ["18", "17", "16", "15", "14", "13", "12", "11"]; // Maxillaire Droit
const QUADRANT_2 = ["21", "22", "23", "24", "25", "26", "27", "28"]; // Maxillaire Gauche
const QUADRANT_4 = ["48", "47", "46", "45", "44", "43", "42", "41"]; // Mandibule Droite
const QUADRANT_3 = ["31", "32", "33", "34", "35", "36", "37", "38"]; // Mandibule Gauche

// Dents lactéales / temporaires (Enfants)
const QUADRANT_5 = ["55", "54", "53", "52", "51"]; // Maxillaire Droit
const QUADRANT_6 = ["61", "62", "63", "64", "65"]; // Maxillaire Gauche
const QUADRANT_8 = ["85", "84", "83", "82", "81"]; // Mandibule Droite
const QUADRANT_7 = ["71", "72", "73", "74", "75"]; // Mandibule Gauche

interface AddChirurgieModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient;
  treatments?: Treatment[];
  onAddTreatment?: (treatment: Treatment) => Promise<void> | void;
  onUpdateTreatment?: (treatment: Treatment) => Promise<void> | void;
  onDeleteTreatment?: (id: string) => Promise<void> | void;
  onUpdatePatient?: (updated: Patient) => void;
  initialTreatment?: Treatment | null;
  category?: string;
  specialtySubType?: string;
  initialToothNumber?: string;
  initialActe?: string;
  targetGroupId?: string;
  forceNewGroup?: boolean;
  lang?: string;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse";
  /** Render the main form inline inside a scrollable multi-tooth container while keeping sub-dialogs portaled. */
  embedded?: boolean;
  /** Compact side-by-side layout used when multiple tooth forms are displayed horizontally on the same page. */
  compactHorizontal?: boolean;
  /** Optional 1-based position shown in the header badge when rendered inside a multi-tooth stack. */
  stackPosition?: { index: number; total: number };
  /** Called instead of onClose once a treatment save (including optional Soin follow-up) finishes. */
  onSavedComplete?: (treatment: Treatment) => void;
}

export type ClinicalCategory =
  | "Urgence"
  | "Visite"
  | "Visite et urgence"
  | "Chirurgie"
  | "Soin dentaire"
  | "Couronne"
  | "Parodontologie"
  | "Prothèse"
  | "Orthodontie"
  | "Esthétique"
  | "Autre acte général";

export type QuickBoxCategory =
  | "Visite et urgence"
  | "Soin dentaire"
  | "Chirurgie"
  | "Couronne";

export type SoinSubGroup =
  | "endodontie"
  | "soin_definitif"
  | "reconstruction_complexe";
export type VisiteUrgenceSubGroup = "visite" | "urgence";
export type SettingsAddSectionKey =
  | "endodontie"
  | "soin_definitif"
  | "reconstruction_complexe"
  | "visite"
  | "urgence"
  | "chirurgie"
  | "couronne";

export interface ClinicalAct {
  name: string;
  category: ClinicalCategory;
  defaultPrice?: number;
  prices: number[];
  soinGroup?: SoinSubGroup;
  visiteUrgenceGroup?: VisiteUrgenceSubGroup;
  protheseGroup?: ProtheseActGroup;
  baseActName?: string;
}

export const ALL_CLINICAL_ACTS: ClinicalAct[] = [
  // Urgence
  {
    name: "Ouverture de chambre pulpaire (Urgence)",
    category: "Urgence",
    defaultPrice: 1500,
    prices: [1000, 1500, 2000, 2500, 3000],
  },
  {
    name: "Pansement calmant (Eugénate / IRM)",
    category: "Urgence",
    defaultPrice: 1500,
    prices: [1000, 1500, 2000, 2500],
  },
  {
    name: "Drainage d'abcès / Incision",
    category: "Urgence",
    defaultPrice: 2000,
    prices: [1500, 2000, 2500, 3000, 4000],
  },
  {
    name: "Traitement d'alvéolite",
    category: "Urgence",
    defaultPrice: 2000,
    prices: [1500, 2000, 2500, 3000],
  },
  {
    name: "Recellement / Dépose provisoire",
    category: "Urgence",
    defaultPrice: 1500,
    prices: [1000, 1500, 2000, 2500],
  },
  {
    name: "Suture / Hémostase d'urgence",
    category: "Urgence",
    defaultPrice: 2000,
    prices: [1500, 2000, 2500, 3000],
  },
  {
    name: "Ordonnance",
    category: "Urgence",
    visiteUrgenceGroup: "urgence",
    defaultPrice: 1000,
    prices: [500, 1000, 1500, 2000],
  },

  // Visite
  {
    name: "Consultation",
    category: "Visite",
    defaultPrice: 1000,
    prices: [0, 500, 1000, 1500, 2000],
  },
  {
    name: "Visite de contrôle",
    category: "Visite",
    defaultPrice: 500,
    prices: [0, 500, 1000, 1500],
  },
  {
    name: "Contrôle post-opératoire",
    category: "Visite",
    defaultPrice: 0,
    prices: [0, 500, 1000],
  },
  {
    name: "Devis / Plan de traitement",
    category: "Visite",
    defaultPrice: 0,
    prices: [0, 500, 1000],
  },
  {
    name: "Lecture radiographique / Avis",
    category: "Visite",
    defaultPrice: 1000,
    prices: [0, 500, 1000, 1500],
  },
  {
    name: "Certificat médical",
    category: "Visite",
    defaultPrice: 500,
    prices: [0, 500, 1000],
  },
  {
    name: "Orientation médicale",
    category: "Visite",
    defaultPrice: 500,
    prices: [0, 500, 1000],
  },

  // Soins définitifs
  {
    name: "Coiffage pulpaire direct",
    category: "Soin dentaire",
    defaultPrice: 2500,
    prices: [1500, 2000, 2500, 3000, 3500],
    soinGroup: "soin_definitif",
  },
  {
    name: "Coiffage pulpaire indirect",
    category: "Soin dentaire",
    defaultPrice: 2000,
    prices: [1500, 2000, 2500, 3000],
    soinGroup: "soin_definitif",
  },
  {
    name: "Obturation composite",
    category: "Soin dentaire",
    defaultPrice: 3500,
    prices: [2500, 3000, 3500, 4000, 5000],
    soinGroup: "soin_definitif",
  },
  {
    name: "Obturation amalgame",
    category: "Soin dentaire",
    defaultPrice: 3000,
    prices: [2000, 2500, 3000, 3500, 4000],
    soinGroup: "soin_definitif",
  },
  {
    name: "Autre matériau d'obturation",
    category: "Soin dentaire",
    defaultPrice: 3000,
    prices: [2000, 2500, 3000, 3500, 4000],
    soinGroup: "soin_definitif",
  },
  {
    name: "Curetage + calmant",
    category: "Soin dentaire",
    defaultPrice: 1500,
    prices: [1000, 1500, 2000, 2500],
    soinGroup: "soin_definitif",
  },
  {
    name: "Curetage + pansement provisoire",
    category: "Soin dentaire",
    defaultPrice: 1500,
    prices: [1000, 1500, 2000, 2500],
    soinGroup: "soin_definitif",
  },

  // Endodontie
  {
    name: "Cavité d'accès",
    category: "Soin dentaire",
    defaultPrice: 1500,
    prices: [1000, 1500, 2000, 2500, 3000],
    soinGroup: "endodontie",
  },
  {
    name: "Pulpotec",
    category: "Soin dentaire",
    defaultPrice: 4000,
    prices: [3000, 3500, 4000, 5000, 6000],
    soinGroup: "endodontie",
  },
  {
    name: "Laisser la dent ouverte",
    category: "Soin dentaire",
    defaultPrice: 1500,
    prices: [1000, 1500, 2000, 2500],
    soinGroup: "endodontie",
  },
  {
    name: "Alésage des canaux",
    category: "Soin dentaire",
    defaultPrice: 2500,
    prices: [1500, 2000, 2500, 3000, 4000],
    soinGroup: "endodontie",
  },
  {
    name: "Médication canalaire",
    category: "Soin dentaire",
    defaultPrice: 2000,
    prices: [1500, 2000, 2500, 3000],
    soinGroup: "endodontie",
  },
  {
    name: "Obturation canalaire",
    category: "Soin dentaire",
    defaultPrice: 6000,
    prices: [4000, 5000, 6000, 7000, 8000],
    soinGroup: "endodontie",
  },
  {
    name: "Désobturation canalaire",
    category: "Soin dentaire",
    defaultPrice: 3000,
    prices: [2000, 2500, 3000, 4000, 5000],
    soinGroup: "endodontie",
  },
  {
    name: "Retrait d'instrument",
    category: "Soin dentaire",
    defaultPrice: 4000,
    prices: [3000, 4000, 5000, 6000],
    soinGroup: "endodontie",
  },
  {
    name: "Bypass",
    category: "Soin dentaire",
    defaultPrice: 3000,
    prices: [2000, 3000, 4000, 5000],
    soinGroup: "endodontie",
  },
  {
    name: "Reconstitution par composite complexe",
    category: "Soin dentaire",
    defaultPrice: 4500,
    prices: [3500, 4000, 4500, 5000, 6000],
    soinGroup: "reconstruction_complexe",
  },
  {
    name: "Reconstitution corono-radiculaire avec tenon",
    category: "Soin dentaire",
    defaultPrice: 6000,
    prices: [4000, 5000, 6000, 8000, 10000],
    soinGroup: "reconstruction_complexe",
  },
  {
    name: "Onlay",
    category: "Soin dentaire",
    defaultPrice: 12000,
    prices: [8000, 10000, 12000, 15000, 18000],
    soinGroup: "reconstruction_complexe",
  },
  {
    name: "Overlay",
    category: "Soin dentaire",
    defaultPrice: 14000,
    prices: [10000, 12000, 14000, 16000, 20000],
    soinGroup: "reconstruction_complexe",
  },

  // Chirurgie & Extractions
  {
    name: "Extraction simple",
    category: "Chirurgie",
    defaultPrice: 3000,
    prices: [2000, 2500, 3000, 3500, 4000],
  },
  {
    name: "Extraction chirurgicale",
    category: "Chirurgie",
    defaultPrice: 6000,
    prices: [4000, 5000, 6000, 7000, 8000],
  },

  // Parodontologie
  {
    name: "Détartrage et polissage",
    category: "Parodontologie",
    defaultPrice: 4000,
    prices: [3000, 3500, 4000, 5000],
  },
  {
    name: "Surfaçage radiculaire",
    category: "Parodontologie",
    defaultPrice: 5000,
    prices: [4000, 5000, 6000, 8000],
  },
  {
    name: "Curetage parodontal",
    category: "Parodontologie",
    defaultPrice: 4500,
    prices: [3500, 4500, 5000, 6000],
  },
  {
    name: "Gingivectomie",
    category: "Parodontologie",
    defaultPrice: 4500,
    prices: [3500, 4500, 5000, 6000],
  },
  {
    name: "Traitement de poche parodontale",
    category: "Parodontologie",
    defaultPrice: 3500,
    prices: [2500, 3500, 4500],
  },
  {
    name: "Irrigation sous-gingivale",
    category: "Parodontologie",
    defaultPrice: 2000,
    prices: [1500, 2000, 2500],
  },
  {
    name: "Attelle de contention parodontale",
    category: "Parodontologie",
    defaultPrice: 8000,
    prices: [6000, 8000, 10000],
  },
  {
    name: "Élongation coronaire",
    category: "Parodontologie",
    defaultPrice: 6000,
    prices: [5000, 6000, 8000],
  },
  {
    name: "Greffe gingivale",
    category: "Parodontologie",
    defaultPrice: 15000,
    prices: [12000, 15000, 20000],
  },
  {
    name: "Maintenance parodontale",
    category: "Parodontologie",
    defaultPrice: 3000,
    prices: [2000, 3000, 4000],
  },

  // Prothèse
  {
    name: "Prothèse amovible",
    category: "Prothèse",
    defaultPrice: 25000,
    prices: [20000, 25000, 30000, 40000],
  },
  {
    name: "Bridge",
    category: "Prothèse",
    defaultPrice: 45000,
    prices: [35000, 45000, 55000, 60000],
  },
  {
    name: "Prothèse sur implant",
    category: "Prothèse",
    defaultPrice: 60000,
    prices: [45000, 60000, 80000, 100000],
  },
  {
    name: "Couronne céramo-métallique",
    category: "Prothèse",
    defaultPrice: 18000,
    prices: [15000, 18000, 20000, 22000],
  },
  {
    name: "Couronne zircone",
    category: "Prothèse",
    defaultPrice: 28000,
    prices: [22000, 25000, 28000, 30000],
  },
  {
    name: "Couronne E-max",
    category: "Prothèse",
    defaultPrice: 30000,
    prices: [25000, 28000, 30000, 35000],
  },
  {
    name: "Bridge dentaire",
    category: "Prothèse",
    defaultPrice: 45000,
    prices: [35000, 45000, 55000, 60000],
  },
  {
    name: "Prothèse amovible partielle (PAP)",
    category: "Prothèse",
    defaultPrice: 25000,
    prices: [20000, 25000, 30000],
  },
  {
    name: "Prothèse amovible complète (PAC)",
    category: "Prothèse",
    defaultPrice: 40000,
    prices: [35000, 40000, 45000, 50000],
  },
  {
    name: "Prothèse adjointe sur stellite",
    category: "Prothèse",
    defaultPrice: 35000,
    prices: [30000, 35000, 40000],
  },
  {
    name: "Inlay-core / Faux moignon",
    category: "Prothèse",
    defaultPrice: 8000,
    prices: [6000, 8000, 10000],
  },
  {
    name: "Prothèse provisoire",
    category: "Prothèse",
    defaultPrice: 5000,
    prices: [3000, 4000, 5000, 6000],
  },
  {
    name: "Réparation / Rebasage de prothèse",
    category: "Prothèse",
    defaultPrice: 4000,
    prices: [2500, 3000, 4000, 5000],
  },

  // Orthodontie
  {
    name: "Bilan orthodontique (ODF)",
    category: "Orthodontie",
    defaultPrice: 5000,
    prices: [3000, 4000, 5000, 6000],
  },
  {
    name: "Appareil multi-attaches (ODF)",
    category: "Orthodontie",
    defaultPrice: 120000,
    prices: [100000, 120000, 140000],
  },
  {
    name: "Appareil amovible (ODF)",
    category: "Orthodontie",
    defaultPrice: 25000,
    prices: [20000, 25000, 30000],
  },
  {
    name: "Aligneurs transparents",
    category: "Orthodontie",
    defaultPrice: 150000,
    prices: [120000, 150000, 180000],
  },
  {
    name: "Activation / Contrôle ODF",
    category: "Orthodontie",
    defaultPrice: 4000,
    prices: [3000, 4000, 5000],
  },
  {
    name: "Contention orthodontique",
    category: "Orthodontie",
    defaultPrice: 10000,
    prices: [8000, 10000, 12000],
  },
  {
    name: "Disjoncteur / Mainteneur d'espace",
    category: "Orthodontie",
    defaultPrice: 20000,
    prices: [15000, 20000, 25000],
  },

  // Esthétique
  {
    name: "Éclaircissement dentaire (Blanchiment)",
    category: "Esthétique",
    defaultPrice: 20000,
    prices: [15000, 20000, 25000],
  },
  {
    name: "Facette céramique",
    category: "Esthétique",
    defaultPrice: 30000,
    prices: [25000, 30000, 35000],
  },
  {
    name: "Facette E-max",
    category: "Esthétique",
    defaultPrice: 35000,
    prices: [30000, 35000, 40000],
  },
  {
    name: "Facette composite",
    category: "Esthétique",
    defaultPrice: 10000,
    prices: [8000, 10000, 12000],
  },
  {
    name: "Restauration esthétique antérieure",
    category: "Esthétique",
    defaultPrice: 6000,
    prices: [4000, 5000, 6000, 8000],
  },
  {
    name: "Bijou dentaire",
    category: "Esthétique",
    defaultPrice: 4000,
    prices: [3000, 4000, 5000],
  },
  {
    name: "Fermeture de diastème",
    category: "Esthétique",
    defaultPrice: 8000,
    prices: [6000, 8000, 10000],
  },
  {
    name: "Gingivoplastie esthétique",
    category: "Esthétique",
    defaultPrice: 12000,
    prices: [8000, 10000, 12000, 15000],
  },
  {
    name: "Dépigmentation gingivale",
    category: "Esthétique",
    defaultPrice: 15000,
    prices: [10000, 15000, 20000],
  },
];

export function detectActCategory(
  act: string,
  fallback = "Soin dentaire"
): ClinicalCategory {
  const lower = (act || "").toLowerCase().trim();
  const matched = ALL_CLINICAL_ACTS.find((a) => a.name.toLowerCase() === lower);
  if (matched) return matched.category;

  if (
    lower.includes("urgence") ||
    lower.includes("abcès") ||
    lower.includes("abces") ||
    lower.includes("drainage") ||
    lower.includes("ouverture de chambre") ||
    lower.includes("pansement calmant") ||
    lower.includes("eugénate") ||
    lower.includes("eugenate") ||
    lower.includes("hémostase") ||
    lower.includes("hemostase") ||
    lower.includes("recellement") ||
    lower.includes("alvéolite") ||
    lower.includes("alveolite") ||
    lower.includes("ordonnance")
  ) {
    return "Urgence";
  }

  if (
    lower.includes("visite") ||
    lower.includes("consultation") ||
    lower.includes("contrôle") ||
    lower.includes("controle") ||
    lower.includes("devis") ||
    lower.includes("bilan dentaire") ||
    lower.includes("lecture radio") ||
    lower.includes("certificat")
  ) {
    return "Visite";
  }

  if (
    lower.includes("orthodont") ||
    lower.includes("odf") ||
    lower.includes("multi-attache") ||
    lower.includes("aligneur") ||
    lower.includes("disjoncteur")
  ) {
    return "Orthodontie";
  }

  if (
    lower.includes("facette") ||
    lower.includes("veneer") ||
    lower.includes("lumineer") ||
    lower.includes("blanchiment") ||
    lower.includes("éclaircissement") ||
    lower.includes("eclaircissement") ||
    lower.includes("esthét") ||
    lower.includes("esthet") ||
    lower.includes("bijou") ||
    lower.includes("strass") ||
    lower.includes("cristal") ||
    lower.includes("diastème") ||
    lower.includes("diasteme") ||
    lower.includes("gingivoplastie") ||
    lower.includes("dépigmentation") ||
    lower.includes("depigmentation") ||
    lower.includes("sourire gingival") ||
    lower.includes("wax-up") ||
    lower.includes("mock-up") ||
    lower.includes("micro-abrasion") ||
    lower.includes("infiltration")
  ) {
    return "Esthétique";
  }

  if (
    lower.includes("proth") ||
    lower.includes("couronne") ||
    lower.includes("bridge") ||
    lower.includes("stellite") ||
    lower.includes("inlay-core") ||
    lower.includes("faux moignon") ||
    lower.includes("rebasage") ||
    lower.includes("zircone")
  ) {
    return "Prothèse";
  }

  if (
    lower.includes("extraction") ||
    lower.includes("chirurg") ||
    lower.includes("alvéol") ||
    lower.includes("alveol") ||
    lower.includes("kyste") ||
    lower.includes("suture") ||
    lower.includes("frénec") ||
    lower.includes("frenec") ||
    lower.includes("implant") ||
    lower.includes("osseuse") ||
    lower.includes("incluse")
  ) {
    return "Chirurgie";
  }

  if (
    lower.includes("détartrage") ||
    lower.includes("detartrage") ||
    lower.includes("parodont") ||
    lower.includes("surfaçage") ||
    lower.includes("surfacage") ||
    lower.includes("contention") ||
    lower.includes("poche") ||
    lower.includes("greffe")
  ) {
    return "Parodontologie";
  }

  if (
    lower.includes("pulpotec") ||
    lower.includes("amalgame") ||
    lower.includes("composite") ||
    lower.includes("obturation") ||
    lower.includes("endo") ||
    lower.includes("carie") ||
    lower.includes("pulpe") ||
    lower.includes("pulpaire") ||
    lower.includes("coiffage") ||
    lower.includes("alesage") ||
    lower.includes("alésage") ||
    lower.includes("canaux") ||
    lower.includes("pansement") ||
    lower.includes("calmant") ||
    lower.includes("dent ouverte") ||
    lower.includes("cavite d'acces") ||
    lower.includes("cavité d'accès") ||
    lower.includes("cavite dacces") ||
    lower.includes("reconstitution") ||
    lower.includes("reconstruction") ||
    lower.includes("tenon") ||
    lower.includes("rcr") ||
    lower.includes("inlay") ||
    lower.includes("onlay") ||
    lower.includes("overlay") ||
    lower.includes("canalaire") ||
    lower.includes("medication") ||
    lower.includes("médication") ||
    lower.includes("desobturation") ||
    lower.includes("désobturation") ||
    lower.includes("retrait d'instrument") ||
    lower.includes("bypass") ||
    lower.includes("sillon")
  ) {
    return "Soin dentaire";
  }

  if (
    fallback === "Urgence" ||
    fallback === "Visite" ||
    fallback === "Chirurgie" ||
    fallback === "Couronne" ||
    fallback === "Parodontologie" ||
    fallback === "Prothèse" ||
    fallback === "Orthodontie" ||
    fallback === "Esthétique" ||
    fallback === "Autre acte général"
  ) {
    return fallback;
  }
  return "Soin dentaire";
}

const FOUR_BOX_META: {
  id: QuickBoxCategory;
  label: string;
  cardActive: string;
  cardIdle: string;
  actSelected: string;
  actHover: string;
  dotColor: string;
}[] = [
  {
    id: "Visite et urgence",
    label: "Visite et urgence",
    cardActive:
      "bg-sky-600 border-sky-700 text-white shadow-lg shadow-sky-600/25 ring-2 ring-sky-400/40",
    cardIdle:
      "bg-white border-sky-200 text-slate-800 hover:border-sky-400 hover:bg-sky-50/60",
    actSelected:
      "bg-sky-600 border-sky-700 text-white shadow-lg shadow-sky-600/20",
    actHover:
      "bg-white border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 text-slate-800",
    dotColor: "bg-sky-600",
  },
  {
    id: "Soin dentaire",
    label: "Soin",
    cardActive:
      "bg-emerald-600 border-emerald-700 text-white shadow-lg shadow-emerald-600/25 ring-2 ring-emerald-400/40",
    cardIdle:
      "bg-white border-emerald-200 text-slate-800 hover:border-emerald-400 hover:bg-emerald-50/60",
    actSelected:
      "bg-emerald-600 border-emerald-700 text-white shadow-lg shadow-emerald-600/20",
    actHover:
      "bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 text-slate-800",
    dotColor: "bg-emerald-600",
  },
  {
    id: "Chirurgie",
    label: "Extraction",
    cardActive:
      "bg-rose-600 border-rose-700 text-white shadow-lg shadow-rose-600/25 ring-2 ring-rose-400/40",
    cardIdle:
      "bg-white border-rose-200 text-slate-800 hover:border-rose-400 hover:bg-rose-50/60",
    actSelected:
      "bg-rose-600 border-rose-700 text-white shadow-lg shadow-rose-600/20",
    actHover:
      "bg-white border-slate-200 hover:border-rose-400 hover:bg-rose-50/50 text-slate-800",
    dotColor: "bg-rose-600",
  },
  {
    id: "Couronne",
    label: "Couronne",
    cardActive:
      "bg-indigo-600 border-indigo-700 text-white shadow-lg shadow-indigo-600/25 ring-2 ring-indigo-400/40",
    cardIdle:
      "bg-white border-indigo-200 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/60",
    actSelected:
      "bg-indigo-600 border-indigo-700 text-white shadow-lg shadow-indigo-600/20",
    actHover:
      "bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-slate-800",
    dotColor: "bg-indigo-600",
  },
];

const DEFAULT_COURONNE_ACTS: ClinicalAct[] = [
  {
    name: "Préparation et prise d'empreinte",
    category: "Couronne",
    defaultPrice: 4000,
    prices: [2000, 3000, 4000, 5000],
  },
  {
    name: "Couronne céramo-métallique",
    category: "Couronne",
    defaultPrice: 18000,
    prices: [15000, 18000, 20000, 22000],
  },
  {
    name: "Couronne zircone",
    category: "Couronne",
    defaultPrice: 28000,
    prices: [22000, 25000, 28000, 30000],
  },
  {
    name: "Couronne E-max",
    category: "Couronne",
    defaultPrice: 30000,
    prices: [25000, 28000, 30000, 35000],
  },
  {
    name: "Couronne provisoire",
    category: "Couronne",
    defaultPrice: 4000,
    prices: [3000, 4000, 5000, 6000],
  },
  {
    name: "Inlay-core / Faux moignon",
    category: "Couronne",
    defaultPrice: 8000,
    prices: [6000, 8000, 10000],
  },
  {
    name: "Rescellement de couronne",
    category: "Couronne",
    defaultPrice: 3000,
    prices: [2000, 3000, 4000, 5000],
  },
];

const PROTHESE_TOTALE_MAIN_STEPS: ClinicalAct[] = [
  {
    name: "Empreinte primaire",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 3000, 4000, 5000],
  },
  {
    name: "Empreinte secondaire (PEI)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 5000, 8000, 10000],
  },
  {
    name: "Enregistrement de l'occlusion (RIM)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 5000, 10000, 15000],
  },
  {
    name: "Choix de la teinte et des dents",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 5000, 10000],
  },
  {
    name: "Essayage esthétique sur cire",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 5000, 10000, 15000],
  },
  {
    name: "Pose et livraison",
    category: "Prothèse",
    defaultPrice: 40000,
    prices: [30000, 35000, 40000, 45000, 50000],
  },
];

const PROTHESE_TOTALE_FOLLOWUP_STEPS: ClinicalAct[] = [
  {
    name: "Contrôle et retouches",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 1000, 2000, 3000],
  },
  {
    name: "Rebasage",
    category: "Prothèse",
    defaultPrice: 5000,
    prices: [4000, 5000, 6000, 8000],
  },
  {
    name: "Réparation de prothèse",
    category: "Prothèse",
    defaultPrice: 4000,
    prices: [2500, 3000, 4000, 5000],
  },
  {
    name: "Prothèse provisoire",
    category: "Prothèse",
    defaultPrice: 10000,
    prices: [5000, 8000, 10000, 15000],
  },
];

const PROTHESE_TOTALE_ALL_STEPS: ClinicalAct[] = [
  ...PROTHESE_TOTALE_MAIN_STEPS,
  ...PROTHESE_TOTALE_FOLLOWUP_STEPS,
];

const PROTHESE_TOTALE_MAIN_STEP_NAMES = new Set(
  PROTHESE_TOTALE_MAIN_STEPS.map((s) => s.name.toLowerCase())
);

const CUSTOM_QUICK_ACTS_STORAGE_KEY = "customQuickCategoryActs_v1";
const CUSTOM_QUICK_MOTIFS_STORAGE_KEY = "customQuickMotifs_v1";
const QUICK_BOX_CATEGORIES: QuickBoxCategory[] = [
  "Visite et urgence",
  "Soin dentaire",
  "Chirurgie",
  "Couronne",
];

type SettingsTabKey = QuickBoxCategory | "Motif";
export type MotifSubGroup = "symptomes" | "demandes";

export interface CustomMotifsConfig {
  symptomes: string[];
  demandes: string[];
  generalSymptomes: string[];
  generalDemandes: string[];
}

const DEFAULT_STANDARD_MOTIFS: { symptomes: string[]; demandes: string[] } = {
  symptomes: [
    "Douleur spontanée",
    "Douleur provoquée",
    "Carie",
    "Plombage tombé",
    "Sensibilité dentaire",
    "Abcès",
  ],
  demandes: [
    "Fracture dentaire",
    "Mobilité dentaire",
    "Couronne descellée",
    "Esthétique",
    "Contrôle",
    "Urgence",
  ],
};

const DEFAULT_GENERAL_MOTIFS: { symptomes: string[]; demandes: string[] } = {
  symptomes: [
    "Douleur",
    "Détartrage",
    "Obturation",
    "Extraction",
    "Saignement gingival",
  ],
  demandes: [
    "Contrôle",
    "Urgence",
    "Blanchiment",
    "Orthodontie",
    "Prothèse",
  ],
};

function normalizeMotifList(raw: unknown, fallback: string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function loadCustomQuickMotifs(): CustomMotifsConfig {
  const defaults: CustomMotifsConfig = {
    symptomes: [...DEFAULT_STANDARD_MOTIFS.symptomes],
    demandes: [...DEFAULT_STANDARD_MOTIFS.demandes],
    generalSymptomes: [...DEFAULT_GENERAL_MOTIFS.symptomes],
    generalDemandes: [...DEFAULT_GENERAL_MOTIFS.demandes],
  };
  try {
    const raw = localStorage.getItem(CUSTOM_QUICK_MOTIFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    return {
      symptomes: normalizeMotifList(parsed.symptomes, defaults.symptomes),
      demandes: normalizeMotifList(parsed.demandes, defaults.demandes),
      generalSymptomes: normalizeMotifList(
        parsed.generalSymptomes,
        defaults.generalSymptomes
      ),
      generalDemandes: normalizeMotifList(
        parsed.generalDemandes,
        defaults.generalDemandes
      ),
    };
  } catch (_) {
    return defaults;
  }
}

function isReconstructionActName(name: string): boolean {
  const lower = (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return (
    lower.includes("reconstitution") ||
    lower.includes("reconstruction") ||
    lower.includes("tenon") ||
    lower.includes("rcr") ||
    lower.includes("inlay") ||
    lower.includes("onlay") ||
    lower.includes("overlay")
  );
}

function isEndoActName(name: string): boolean {
  if (isCustomMaterialActName(name) || isCoiffageActName(name)) return false;
  const lower = (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (isReconstructionActName(lower)) return false;
  return (
    lower.includes("pulpot") ||
    lower.includes("pulpect") ||
    lower.includes("canalaire") ||
    lower.includes("canaux") ||
    lower.includes("alesage") ||
    lower.includes("endo") ||
    lower.includes("devital") ||
    lower.includes("nerf") ||
    lower.includes("curetage") ||
    lower.includes("pansement") ||
    lower.includes("calmant") ||
    lower.includes("dent ouverte") ||
    lower.includes("cavite d'acces") ||
    lower.includes("cavite dacces") ||
    lower.includes("medication") ||
    lower.includes("desobturation") ||
    lower.includes("retrait d'instrument") ||
    lower.includes("retrait d instrument") ||
    /\bbypass\b/.test(lower) ||
    lower.includes("racine")
  );
}

function migrateLegacyQuickActName(name: string): string {
  const clean = name.trim();
  const norm = clean
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (
    norm === "cavite d'acces + pansement" ||
    norm === "cavite dacces + pansement"
  ) {
    return "Cavité d'accès";
  }
  if (norm === "curetage + pansement") {
    return "Curetage + calmant";
  }
  if (norm === "consultation / bilan dentaire") {
    return "Consultation";
  }
  if (
    norm === "inlay / onlay" ||
    norm === "inlay/onlay" ||
    norm === "inlay - onlay" ||
    norm === "inlay-onlay" ||
    norm === "inlay"
  ) {
    return "Onlay";
  }
  return clean;
}

function resolveSoinGroup(act: { name: string; soinGroup?: SoinSubGroup }): SoinSubGroup {
  if (
    act.soinGroup === "endodontie" ||
    act.soinGroup === "soin_definitif" ||
    act.soinGroup === "reconstruction_complexe"
  ) {
    return act.soinGroup;
  }
  if (isCuretagePansementActName(act.name)) return "soin_definitif";
  if (isReconstructionActName(act.name)) return "reconstruction_complexe";
  return isEndoActName(act.name) ? "endodontie" : "soin_definitif";
}

function resolveVisiteUrgenceGroup(act: {
  name: string;
  visiteUrgenceGroup?: VisiteUrgenceSubGroup;
}): VisiteUrgenceSubGroup {
  if (act.visiteUrgenceGroup === "visite" || act.visiteUrgenceGroup === "urgence") {
    return act.visiteUrgenceGroup;
  }
  return detectActCategory(act.name, "Visite") === "Visite" ? "visite" : "urgence";
}

function buildDefaultQuickActsForCategory(
  cat: QuickBoxCategory,
  storedSubOptionsMap: Record<string, { label: string; prices: number[] }[]>,
  storedQuickPrices: number[]
): ClinicalAct[] {
  const baseActs =
    cat === "Visite et urgence"
      ? ALL_CLINICAL_ACTS.filter(
          (a) => a.category === "Visite" || a.category === "Urgence"
        )
      : cat === "Couronne"
      ? DEFAULT_COURONNE_ACTS
      : ALL_CLINICAL_ACTS.filter((a) => a.category === cat);

  const customList =
    cat === "Visite et urgence"
      ? [
          ...(storedSubOptionsMap["visite"] || []),
          ...(storedSubOptionsMap["urgence"] || []),
        ]
      : cat === "Soin dentaire"
      ? storedSubOptionsMap["soin_dentaire"] || []
      : cat === "Couronne"
      ? storedSubOptionsMap["couronne"] || []
      : storedSubOptionsMap["chirurgie"] || [];

  const merged = baseActs.map((act) => {
    const customMatch = customList.find(
      (c) =>
        migrateLegacyQuickActName(c.label).toLowerCase() ===
        act.name.toLowerCase().trim()
    );
    const soinGroup =
      cat === "Soin dentaire"
        ? resolveSoinGroup({ name: act.name, soinGroup: act.soinGroup })
        : undefined;
    const visiteUrgenceGroup =
      cat === "Visite et urgence"
        ? act.category === "Urgence"
          ? ("urgence" as VisiteUrgenceSubGroup)
          : act.category === "Visite"
          ? ("visite" as VisiteUrgenceSubGroup)
          : resolveVisiteUrgenceGroup({ name: act.name, visiteUrgenceGroup: act.visiteUrgenceGroup })
        : undefined;
    if (customMatch && customMatch.prices.length > 0) {
      const nonZero = customMatch.prices.filter((p) => p > 0);
      if (nonZero.length > 0) {
        return {
          ...act,
          category: cat,
          prices: customMatch.prices,
          defaultPrice: nonZero[0],
          ...(soinGroup ? { soinGroup } : {}),
          ...(visiteUrgenceGroup ? { visiteUrgenceGroup } : {}),
        };
      }
    }
    return {
      ...act,
      category: cat,
      ...(soinGroup ? { soinGroup } : {}),
      ...(visiteUrgenceGroup ? { visiteUrgenceGroup } : {}),
    };
  });

  customList.forEach((c) => {
    const migratedLabel = c.label ? migrateLegacyQuickActName(c.label) : "";
    const migratedLower = migratedLabel
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
    if (
      migratedLower === "pansement calmant" ||
      (cat === "Soin dentaire" &&
        (migratedLower === "pansement" ||
          migratedLower === "calmant" ||
          migratedLower === "reconstitution corono-radiculaire (rcr)" ||
          migratedLower === "reconstitution corono-radiculaire" ||
          migratedLower === "rcr"))
    ) {
      return;
    }
    if (
      migratedLabel &&
      !merged.some((m) => m.name.toLowerCase().trim() === migratedLabel.toLowerCase())
    ) {
      const validPrices = c.prices.filter((p) => p >= 0);
      merged.push({
        name: migratedLabel,
        category: cat,
        defaultPrice: validPrices[0] ?? 0,
        prices: validPrices.length > 0 ? validPrices : storedQuickPrices.slice(0, 5),
        ...(cat === "Soin dentaire"
          ? { soinGroup: resolveSoinGroup({ name: migratedLabel }) }
          : {}),
        ...(cat === "Visite et urgence"
          ? { visiteUrgenceGroup: resolveVisiteUrgenceGroup({ name: migratedLabel }) }
          : {}),
      });
    }
  });

  return merged;
}

function normalizeStoredActsArray(
  rawArr: any[],
  cat: QuickBoxCategory,
  storedQuickPrices: number[]
): ClinicalAct[] {
  const seen = new Set<string>();
  const out: ClinicalAct[] = [];
  for (const item of rawArr) {
    if (!item || typeof item.name !== "string") continue;
    const cleanName = migrateLegacyQuickActName(item.name);
    if (cleanName) {
      const key = cleanName.toLowerCase().replace(/’/g, "'");
      if (key === "extraction d'urgence") continue;
      if (seen.has(key)) continue;
      seen.add(key);
    }

    const parsedPrices = Array.isArray(item.prices)
      ? Array.from(
          new Set<number>(
            item.prices
              .map(Number)
              .filter((n: number) => !isNaN(n) && n >= 0)
          )
        )
      : [];
    const prices =
      parsedPrices.length > 0 ? parsedPrices : storedQuickPrices.slice(0, 5);
    const firstPos = prices.find((p) => p > 0);
    const explicitGroup =
      item.soinGroup === "endodontie" ||
      item.soinGroup === "soin_definitif" ||
      item.soinGroup === "reconstruction_complexe"
        ? (item.soinGroup as SoinSubGroup)
        : undefined;
    const explicitVisiteUrgenceGroup =
      item.visiteUrgenceGroup === "visite" || item.visiteUrgenceGroup === "urgence"
        ? (item.visiteUrgenceGroup as VisiteUrgenceSubGroup)
        : undefined;
    const explicitBaseActName =
      typeof item.baseActName === "string" && item.baseActName.trim()
        ? migrateLegacyQuickActName(item.baseActName)
        : undefined;
    out.push({
      name: cleanName,
      category: cat,
      prices,
      defaultPrice: firstPos ?? prices[0] ?? 0,
      ...(explicitBaseActName ? { baseActName: explicitBaseActName } : {}),
      ...(cat === "Soin dentaire"
        ? { soinGroup: resolveSoinGroup({ name: cleanName, soinGroup: explicitGroup }) }
        : {}),
      ...(cat === "Visite et urgence"
        ? {
            visiteUrgenceGroup: resolveVisiteUrgenceGroup({
              name: cleanName,
              visiteUrgenceGroup: explicitVisiteUrgenceGroup,
            }),
          }
        : {}),
    });
  }
  return inferMissingBaseActNames(out, cat);
}

function loadCustomQuickCategoryActs(
  storedSubOptionsMap: Record<string, { label: string; prices: number[] }[]>,
  storedQuickPrices: number[]
): Record<QuickBoxCategory, ClinicalAct[]> {
  const defaults: Record<QuickBoxCategory, ClinicalAct[]> = {
    "Visite et urgence": buildDefaultQuickActsForCategory(
      "Visite et urgence",
      storedSubOptionsMap,
      storedQuickPrices
    ),
    "Soin dentaire": buildDefaultQuickActsForCategory(
      "Soin dentaire",
      storedSubOptionsMap,
      storedQuickPrices
    ),
    Chirurgie: buildDefaultQuickActsForCategory(
      "Chirurgie",
      storedSubOptionsMap,
      storedQuickPrices
    ),
    Couronne: buildDefaultQuickActsForCategory(
      "Couronne",
      storedSubOptionsMap,
      storedQuickPrices
    ),
  };

  try {
    const raw = localStorage.getItem(CUSTOM_QUICK_ACTS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;

    const result = { ...defaults };
    if (Array.isArray(parsed["Visite et urgence"])) {
      result["Visite et urgence"] = normalizeStoredActsArray(
        parsed["Visite et urgence"],
        "Visite et urgence",
        storedQuickPrices
      );
    } else if (Array.isArray(parsed["Visite"]) || Array.isArray(parsed["Urgence"])) {
      result["Visite et urgence"] = normalizeStoredActsArray(
        [
          ...(Array.isArray(parsed["Visite"]) ? parsed["Visite"] : []),
          ...(Array.isArray(parsed["Urgence"]) ? parsed["Urgence"] : []),
        ],
        "Visite et urgence",
        storedQuickPrices
      );
    }

    if (
      Array.isArray(result["Visite et urgence"]) &&
      result["Visite et urgence"].some(
        (a) => a.name.toLowerCase().trim() === "certificat / orientation médicale"
      )
    ) {
      const migratedVisite: ClinicalAct[] = [];
      const seenNames = new Set(
        result["Visite et urgence"].map((a) => a.name.toLowerCase().trim())
      );
      for (const act of result["Visite et urgence"]) {
        if (act.name.toLowerCase().trim() === "certificat / orientation médicale") {
          if (!seenNames.has("certificat médical")) {
            migratedVisite.push({ ...act, name: "Certificat médical" });
            seenNames.add("certificat médical");
          }
          if (!seenNames.has("orientation médicale")) {
            migratedVisite.push({ ...act, name: "Orientation médicale" });
            seenNames.add("orientation médicale");
          }
        } else {
          migratedVisite.push(act);
        }
      }
      result["Visite et urgence"] = migratedVisite;
    }

    if (
      Array.isArray(result["Visite et urgence"]) &&
      result["Visite et urgence"].some(
        (a) =>
          a.name.toLowerCase().trim() ===
          "soulagement douleur aiguë / prescription"
      )
    ) {
      const seenNames = new Set(
        result["Visite et urgence"].map((a) => a.name.toLowerCase().trim())
      );
      const migratedUrgence: ClinicalAct[] = [];
      for (const act of result["Visite et urgence"]) {
        if (
          act.name.toLowerCase().trim() ===
          "soulagement douleur aiguë / prescription"
        ) {
          if (!seenNames.has("ordonnance")) {
            migratedUrgence.push({
              ...act,
              name: "Ordonnance",
              category: "Urgence",
              visiteUrgenceGroup: "urgence",
            });
            seenNames.add("ordonnance");
          }
        } else {
          migratedUrgence.push(act);
        }
      }
      result["Visite et urgence"] = migratedUrgence;
    }

    if (Array.isArray(parsed["Soin dentaire"])) {
      result["Soin dentaire"] = normalizeStoredActsArray(
        parsed["Soin dentaire"],
        "Soin dentaire",
        storedQuickPrices
      );
      if (localStorage.getItem("customQuickCategoryActs_seeded_v2") !== "1") {
        const existingNames = new Set(
          result["Soin dentaire"].map((a) => a.name.toLowerCase().trim())
        );
        const newEndoSeeds = [
          "Alésage des canaux",
          "Coiffage pulpaire direct",
          "Coiffage pulpaire indirect",
        ];
        let addedAny = false;
        for (const seedName of newEndoSeeds) {
          if (!existingNames.has(seedName.toLowerCase())) {
            const defMatch = defaults["Soin dentaire"].find(
              (d) => d.name.toLowerCase() === seedName.toLowerCase()
            );
            if (defMatch) {
              result["Soin dentaire"].push(defMatch);
              existingNames.add(seedName.toLowerCase());
              addedAny = true;
            }
          }
        }
        try {
          if (addedAny) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_seeded_v2", "1");
        } catch (_) {}
      }
      if (localStorage.getItem("customQuickCategoryActs_coiffage_def_v1") !== "1") {
        let updatedCoiffage = false;
        result["Soin dentaire"] = result["Soin dentaire"].map((a) => {
          const lower = a.name.toLowerCase().trim();
          if (
            (lower === "coiffage pulpaire direct" ||
              lower === "coiffage pulpaire indirect") &&
            a.soinGroup !== "soin_definitif"
          ) {
            updatedCoiffage = true;
            return { ...a, soinGroup: "soin_definitif" as SoinSubGroup };
          }
          return a;
        });
        try {
          if (updatedCoiffage) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_coiffage_def_v1", "1");
        } catch (_) {}
      }
      const hadLegacyCombinedEndo = parsed["Soin dentaire"].some((item: any) => {
        const norm = String(item?.name || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();
        return (
          norm === "curetage + pansement" ||
          norm === "curetage + calmant" ||
          norm === "cavite d'acces + pansement" ||
          norm === "cavite dacces + pansement"
        );
      });
      if (
        hadLegacyCombinedEndo ||
        localStorage.getItem("customQuickCategoryActs_split_endo_v3") !== "1"
      ) {
        const existingNames = new Set(
          result["Soin dentaire"].map((a) => a.name.toLowerCase().trim())
        );
        const splitSeeds = [
          "Cavité d'accès",
          "Laisser la dent ouverte",
        ];
        let addedAnySplit = hadLegacyCombinedEndo;
        for (const seedName of splitSeeds) {
          if (!existingNames.has(seedName.toLowerCase())) {
            const defMatch = defaults["Soin dentaire"].find(
              (d) => d.name.toLowerCase() === seedName.toLowerCase()
            );
            if (defMatch) {
              result["Soin dentaire"].push(defMatch);
              existingNames.add(seedName.toLowerCase());
              addedAnySplit = true;
            }
          }
        }
        try {
          if (addedAnySplit) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_split_endo_v3", "1");
        } catch (_) {}
      }
      if (localStorage.getItem("customQuickCategoryActs_reconstruction_v1") !== "1") {
        const existingNames = new Set(
          result["Soin dentaire"].map((a) => a.name.toLowerCase().trim())
        );
        const reconstructionSeeds = defaults["Soin dentaire"].filter(
          (d) => resolveSoinGroup(d) === "reconstruction_complexe"
        );
        let addedAnyRecon = false;
        for (const seedAct of reconstructionSeeds) {
          if (!existingNames.has(seedAct.name.toLowerCase().trim())) {
            result["Soin dentaire"].push(seedAct);
            existingNames.add(seedAct.name.toLowerCase().trim());
            addedAnyRecon = true;
          }
        }
        try {
          if (addedAnyRecon) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_reconstruction_v1", "1");
        } catch (_) {}
      }
      if (localStorage.getItem("customQuickCategoryActs_endo_order_v9") !== "1") {
        const { next, changed } = migrateSoinDentaireActsOrderAndEntries(
          result["Soin dentaire"],
          defaults["Soin dentaire"]
        );
        result["Soin dentaire"] = next;
        try {
          if (changed) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_endo_order_v9", "1");
        } catch (_) {}
      }
      if (localStorage.getItem("customQuickCategoryActs_tenon_single_v1") !== "1") {
        const normalizeCompare = (s: string) =>
          (s || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
        const targetTenonName = "Reconstitution corono-radiculaire avec tenon";
        const targetTenonKey = normalizeCompare(targetTenonName);
        const migratedSoin: ClinicalAct[] = [];
        let changedTenon = false;
        let insertedTenon = false;
        for (const a of result["Soin dentaire"]) {
          const k = normalizeCompare(a.name);
          if (
            k === "reconstitution avec tenon fibre" ||
            k === "reconstitution avec tenon metallique" ||
            k === "reconstitution avec tenon metalique" ||
            k === targetTenonKey ||
            k === "reconstitution corono radiculaire avec tenon"
          ) {
            if (!insertedTenon) {
              if (a.name !== targetTenonName || a.soinGroup !== "reconstruction_complexe") {
                changedTenon = true;
              }
              migratedSoin.push({
                ...a,
                name: targetTenonName,
                soinGroup: "reconstruction_complexe",
              });
              insertedTenon = true;
            } else {
              changedTenon = true;
            }
            continue;
          }
          migratedSoin.push(a);
        }
        if (!insertedTenon) {
          const seedTenon = defaults["Soin dentaire"].find(
            (d) => normalizeCompare(d.name) === targetTenonKey
          );
          if (seedTenon) {
            const compIdx = migratedSoin.findIndex((a) =>
              normalizeCompare(a.name).includes("composite complexe")
            );
            if (compIdx >= 0) {
              migratedSoin.splice(compIdx + 1, 0, seedTenon);
            } else {
              migratedSoin.push(seedTenon);
            }
            changedTenon = true;
          }
        }
        result["Soin dentaire"] = migratedSoin;
        try {
          if (changedTenon) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_tenon_single_v1", "1");
        } catch (_) {}
      }
      if (localStorage.getItem("customQuickCategoryActs_removed_rcr_v1") !== "1") {
        const normalizeCompare = (s: string) =>
          (s || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
        const filtered = result["Soin dentaire"].filter((a) => {
          const k = normalizeCompare(a.name);
          return (
            k !== "reconstitution corono-radiculaire (rcr)" &&
            k !== "reconstitution corono-radiculaire" &&
            k !== "rcr"
          );
        });
        const removed = filtered.length !== result["Soin dentaire"].length;
        result["Soin dentaire"] = filtered;
        try {
          if (removed) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_removed_rcr_v1", "1");
        } catch (_) {}
      }
      if (localStorage.getItem("customQuickCategoryActs_autre_materiau_v1") !== "1") {
        const normalizeCompare = (s: string) =>
          (s || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
        const targetKey = normalizeCompare(AUTRE_MATERIAU_ACT_NAME);
        const alreadyHas = result["Soin dentaire"].some(
          (a) => normalizeCompare(a.name) === targetKey
        );
        let addedAutre = false;
        if (!alreadyHas) {
          const seedAct = defaults["Soin dentaire"].find(
            (d) => normalizeCompare(d.name) === targetKey
          );
          if (seedAct) {
            const amalgamIdx = result["Soin dentaire"].findIndex(
              (a) => normalizeCompare(a.name) === "obturation amalgame"
            );
            const nextSoin = [...result["Soin dentaire"]];
            if (amalgamIdx >= 0) {
              nextSoin.splice(amalgamIdx + 1, 0, seedAct);
            } else {
              nextSoin.push(seedAct);
            }
            result["Soin dentaire"] = nextSoin;
            addedAutre = true;
          }
        }
        try {
          if (addedAutre) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_autre_materiau_v1", "1");
        } catch (_) {}
      }
      if (localStorage.getItem("customQuickCategoryActs_endo_options_v10") !== "1") {
        const { next, changed } = migrateSoinDentaireActsOrderAndEntries(
          result["Soin dentaire"],
          defaults["Soin dentaire"]
        );
        result["Soin dentaire"] = next;
        try {
          if (changed) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_endo_options_v10", "1");
        } catch (_) {}
      }
    }
    if (Array.isArray(parsed["Chirurgie"])) {
      result["Chirurgie"] = normalizeStoredActsArray(
        parsed["Chirurgie"],
        "Chirurgie",
        storedQuickPrices
      );
      if (localStorage.getItem("customQuickCategoryActs_removed_curetage_alv_v1") !== "1") {
        const filtered = result["Chirurgie"].filter(
          (a) =>
            a.name
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .trim() !== "curetage alveolaire"
        );
        const removed = filtered.length !== result["Chirurgie"].length;
        result["Chirurgie"] = filtered;
        try {
          if (removed) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_removed_curetage_alv_v1", "1");
        } catch (_) {}
      }
    }
    if (Array.isArray(parsed["Couronne"])) {
      result["Couronne"] = normalizeStoredActsArray(
        parsed["Couronne"],
        "Couronne",
        storedQuickPrices
      );
      if (localStorage.getItem("customQuickCategoryActs_couronne_prep_v3") !== "1") {
        const normalizeName = (s: string) =>
          s
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim();
        let didMigratePrep = false;
        result["Couronne"] = result["Couronne"].map((a) => {
          const n = normalizeName(a.name);
          if (n === "preparation et empreinte" || n === "preparation et prise d'empreinte") {
            if (a.name !== "Préparation et prise d'empreinte") {
              didMigratePrep = true;
            }
            return { ...a, name: "Préparation et prise d'empreinte" };
          }
          return a;
        });
        const exists = result["Couronne"].some(
          (a) => normalizeName(a.name) === "preparation et prise d'empreinte"
        );
        const seedAct = defaults["Couronne"].find(
          (d) => normalizeName(d.name) === "preparation et prise d'empreinte"
        );
        if (!exists && seedAct) {
          result["Couronne"] = [seedAct, ...result["Couronne"]];
          didMigratePrep = true;
        }
        try {
          if (didMigratePrep) {
            localStorage.setItem(
              CUSTOM_QUICK_ACTS_STORAGE_KEY,
              JSON.stringify(result)
            );
          }
          localStorage.setItem("customQuickCategoryActs_couronne_prep_v3", "1");
        } catch (_) {}
      }
    }
    return result;
  } catch (_) {
    return defaults;
  }
}

export const AddChirurgieModal: React.FC<AddChirurgieModalProps> = ({
  isOpen,
  onClose,
  patient,
  treatments = [],
  onAddTreatment,
  onUpdateTreatment,
  onDeleteTreatment,
  onUpdatePatient,
  initialTreatment = null,
  category = "Chirurgie",
  specialtySubType = "",
  initialToothNumber = "",
  initialActe = "",
  targetGroupId = "",
  forceNewGroup = false,
  lang = "fr",
  lockedDoctorName = null,
  role = "doctor",
  embedded = false,
  compactHorizontal = false,
  stackPosition,
  onSavedComplete,
}) => {
  const instanceId = useId();
  const toothTotalInputId = embedded
    ? `tooth-total-price-input-${instanceId}`
    : "tooth-total-price-input";
  const motifInputId = embedded
    ? `acte-motif-consultation-input-${instanceId}`
    : "acte-motif-consultation-input";
  const prochainRdvInputId = embedded
    ? `acte-prochain-rdv-input-${instanceId}`
    : "acte-prochain-rdv-input";
  const { receptionSettings, setReceptionSettings } = useSettings();
  const { currentDoctor, currentUser, loginRole, registeredDoctors, publicDoctors } = useAuth();
  const promptPerformingDoctor = useMemo(
    () =>
      shouldPromptPerformingDoctor({
        patientDoctor: patient?.doctor,
        currentDoctor,
        currentUser,
        loginRole,
        registeredDoctors,
        publicDoctors,
        lockedDoctorName,
        role,
      }),
    [
      patient?.doctor,
      currentDoctor,
      currentUser,
      loginRole,
      registeredDoctors,
      publicDoctors,
      lockedDoctorName,
      role,
    ]
  );
  const isDoctorCollector = receptionSettings?.paymentCollector === "doctor";
  const initialTreatmentOtherDoctor = initialTreatment
    ? getOtherDoctorDisplayName(
        initialTreatment.doctor,
        initialTreatment.doctorId,
        currentDoctor,
        currentUser,
        loginRole,
        registeredDoctors,
        patient?.doctor,
        patient?.doctorId
      )
    : null;
  const l: "fr" | "ar" | "en" = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const currency = getCurrencySymbol(receptionSettings?.currency, l);

  const getBoxLabel = (boxId: QuickBoxCategory): string => {
    if (boxId === "Visite et urgence") {
      return l === "ar" ? "كشف وطوارئ" : l === "en" ? "Visit & Emergency" : "Visite et urgence";
    }
    if (boxId === "Soin dentaire") {
      return l === "ar" ? "علاج" : l === "en" ? "Care" : "Soin";
    }
    if (boxId === "Couronne") {
      return "Couronne";
    }
    return l === "ar" ? "قلع" : l === "en" ? "Extraction" : "Extraction";
  };

  const getCategoryDisplayLabel = (cat: string): string => {
    switch (cat) {
      case "Visite et urgence":
        return l === "ar" ? "كشف وطوارئ" : l === "en" ? "Visit & Emergency" : "Visite et urgence";
      case "Visite":
        return l === "ar" ? "كشف" : l === "en" ? "Visit" : "Visite";
      case "Urgence":
        return l === "ar" ? "طوارئ" : l === "en" ? "Emergency" : "Urgence";
      case "Soin dentaire":
        return l === "ar" ? "علاج الأسنان" : l === "en" ? "Dental Care" : "Soin dentaire";
      case "Chirurgie":
        return l === "ar" ? "جراحة / قلع" : l === "en" ? "Surgery / Extraction" : "Chirurgie";
      case "Couronne":
        return "Couronne";
      case "Parodontologie":
        return l === "ar" ? "أمراض اللثة" : l === "en" ? "Periodontics" : "Parodontologie";
      case "Prothèse":
        return l === "ar" ? "تركيبات الأسنان" : l === "en" ? "Prosthodontics" : "Prothèse et implant";
      case "Orthodontie":
        return l === "ar" ? "تقويم الأسنان" : l === "en" ? "Orthodontics" : "Orthodontie";
      case "Esthétique":
        return l === "ar" ? "تجميل الأسنان" : l === "en" ? "Aesthetics" : "Esthétique";
      case "Autre acte général":
        return l === "ar" ? "إجراء عام آخر" : l === "en" ? "Other general act" : "Acte général";
      default:
        return cat;
    }
  };

  const [toothNumber, setToothNumber] = useState("");
  const [acteRealise, setActeRealise] = useState("");
  const [price, setPrice] = useState<number | "">("");
  const [hasManuallyEditedPrice, setHasManuallyEditedPrice] = useState(false);
  const [isFreeSelected, setIsFreeSelected] = useState(false);
  const [paid, setPaid] = useState<number | "">("");
  const [hasManuallyEditedPaid, setHasManuallyEditedPaid] = useState(false);
  const [toothTotalPrice, setToothTotalPrice] = useState<number | "">("");
  const [isToothTotalFreeSelected, setIsToothTotalFreeSelected] = useState(false);
  const [hasManuallyEditedToothTotal, setHasManuallyEditedToothTotal] = useState(false);
  const [observation, setObservation] = useState("");
  const [motifConsultation, setMotifConsultation] = useState("");
  const [actCompletionStatus, setActCompletionStatus] = useState<
    "termine" | "pas_encore" | null
  >(null);
  const [prochainRdv, setProchainRdv] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedPerformingDoctor, setSelectedPerformingDoctor] =
    useState<SelectedPerformingDoctor | null>(null);
  const [doctorSelectionError, setDoctorSelectionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOdontogramOpen, setIsOdontogramOpen] = useState(false);
  const [dentitionType, setDentitionType] = useState<"permanent" | "temporary">("permanent");
  const [selectedBox, setSelectedBox] = useState<ClinicalCategory | null>(null);
  const [rightPanelMode, setRightPanelMode] = useState<
    "none" | "acts" | "prices" | "toothTotalPrices" | "paidPrices" | "motifs" | "prochainRdv"
  >("none");
  const [isActSearching, setIsActSearching] = useState(false);
  const [isMotifSearching, setIsMotifSearching] = useState(false);
  const [isProchainRdvSearching, setIsProchainRdvSearching] = useState(false);
  const [selectedActNames, setSelectedActNames] = useState<string[]>([]);
  const [customMaterialName, setCustomMaterialName] = useState("");
  const [isCustomMaterialInputOpen, setIsCustomMaterialInputOpen] = useState(false);
  const customMaterialInputRef = useRef<HTMLInputElement | null>(null);
  const [coiffageMaterials, setCoiffageMaterials] = useState<{
    direct: string;
    indirect: string;
  }>({ direct: "", indirect: "" });
  const [openCoiffageInput, setOpenCoiffageInput] = useState<CoiffageKind | null>(null);
  const coiffageInputRef = useRef<HTMLInputElement | null>(null);
  const [activeCustomSectionKey, setActiveCustomSectionKey] = useState<string | null>(null);
  const [customSectionCategoryOverride, setCustomSectionCategoryOverride] =
    useState<ClinicalCategory | null>(null);
  const customSectionInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const acteInputRef = useRef<HTMLInputElement | null>(null);
  const motifInputRef = useRef<HTMLInputElement | null>(null);
  const prochainRdvInputRef = useRef<HTMLInputElement | null>(null);
  const sectionWrapperRef = useRef<HTMLDivElement | null>(null);
  const modalCardRef = useRef<HTMLDivElement | null>(null);
  const [isDefinitiveCrownMenuOpen, setIsDefinitiveCrownMenuOpen] = useState(false);
  const [customDefinitiveCrownName, setCustomDefinitiveCrownName] = useState("");
  const customDefinitiveCrownInputRef = useRef<HTMLInputElement | null>(null);
  const definitiveCrownBtnRef = useRef<HTMLButtonElement | null>(null);
  const definitiveCrownPopoverRef = useRef<HTMLDivElement | null>(null);
  const [definitiveCrownMenuPos, setDefinitiveCrownMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    arrowTop: number;
  } | null>(null);
  const [isOnlayOverlayMenuOpen, setIsOnlayOverlayMenuOpen] = useState(false);
  const onlayOverlayBtnRef = useRef<HTMLButtonElement | null>(null);
  const onlayOverlayPopoverRef = useRef<HTMLDivElement | null>(null);
  const [onlayOverlayMenuPos, setOnlayOverlayMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
    arrowTop: number;
  } | null>(null);
  const definitiveCrownCloseTimerRef = useRef<number | null>(null);
  const onlayOverlayCloseTimerRef = useRef<number | null>(null);
  const definitiveCrownHoverOpenedAtRef = useRef<number>(0);
  const onlayOverlayHoverOpenedAtRef = useRef<number>(0);
  const sideActsRootRef = useRef<HTMLDivElement | null>(null);
  const [actsSideLayout, setActsSideLayout] = useState<{
    useSideColumns: boolean;
    top: number;
    rightLeftEdge: number;
    colWidth: number;
    maxHeight: number;
    alignedHeight: number;
    colCount: number;
  } | null>(null);
  const priceFieldRef = useRef<HTMLDivElement | null>(null);
  const toothTotalFieldRef = useRef<HTMLDivElement | null>(null);
  const toothTotalInputBoxRef = useRef<HTMLDivElement | null>(null);
  const toothTotalInputRef = useRef<HTMLInputElement | null>(null);
  const paidFieldRef = useRef<HTMLDivElement | null>(null);
  const paidDropdownRef = useRef<HTMLDivElement | null>(null);
  const priceDropdownRef = useRef<HTMLDivElement | null>(null);
  const [priceDropdownPos, setPriceDropdownPos] = useState<{
    useSideColumn: boolean;
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const [postSaveTreatment, setPostSaveTreatment] = useState<Treatment | null>(null);
  const [postSaveStatus, setPostSaveStatus] = useState<"termine" | "pas_encore" | null>(null);
  const [isSavingPostSave, setIsSavingPostSave] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isActsSettingsOpen, setIsActsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabKey>("Visite et urgence");
  const [settingsDraft, setSettingsDraft] = useState<
    Record<
      QuickBoxCategory,
      {
        name: string;
        priceInputs: string[];
        soinGroup?: SoinSubGroup;
        visiteUrgenceGroup?: VisiteUrgenceSubGroup;
        baseActName?: string;
      }[]
    >
  >({
    "Visite et urgence": [],
    "Soin dentaire": [],
    Chirurgie: [],
    Couronne: [],
  });
  const [customMotifs, setCustomMotifs] = useState<CustomMotifsConfig>(() =>
    loadCustomQuickMotifs()
  );
  const [motifsDraft, setMotifsDraft] = useState<{
    symptomes: string[];
    demandes: string[];
  }>({
    symptomes: [],
    demandes: [],
  });
  const [newMotifInputs, setNewMotifInputs] = useState<{
    symptomes: string;
    demandes: string;
  }>({
    symptomes: "",
    demandes: "",
  });
  const [pendingActsSettingsConfirm, setPendingActsSettingsConfirm] = useState<
    | { kind: "delete_act"; category: QuickBoxCategory; index: number; label: string }
    | {
        kind: "delete_price";
        category: QuickBoxCategory;
        rowIndex: number;
        priceIndex: number;
        label: string;
      }
    | { kind: "delete_motif"; group: MotifSubGroup; index: number; label: string }
    | { kind: "reset_category"; tab: SettingsTabKey }
    | null
  >(null);
  const isSelfPersistingActsRef = useRef(false);
  const actsSaveDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingServerActsSettingsRef = useRef<any>(null);
  const latestReceptionSettingsRef = useRef(receptionSettings);
  latestReceptionSettingsRef.current = receptionSettings;
  const customMotifsRef = useRef(customMotifs);
  customMotifsRef.current = customMotifs;

  // Tarifs personnalisés sauvegardés localement (si disponibles)
  const storedQuickPrices = useMemo<number[]>(() => {
    try {
      const saved = localStorage.getItem("customQuickPrices");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(Number).filter((n) => !isNaN(n) && n >= 0);
        }
      }
    } catch (_) {}
    return DEFAULT_QUICK_PRICES;
  }, [isOpen]);

  const storedSubOptionsMap = useMemo<Record<string, { label: string; prices: number[] }[]>>(() => {
    try {
      const saved = localStorage.getItem("customSubOptions");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object") {
          const out: Record<string, { label: string; prices: number[] }[]> = {};
          for (const key of Object.keys(parsed)) {
            const arr = parsed[key]?.fr;
            if (Array.isArray(arr)) {
              out[key] = arr.map((item: any) => ({
                label: String(item.label || ""),
                prices: Array.isArray(item.prices)
                  ? item.prices
                      .filter((_: any, idx: number) => !item.hiddenPrices?.[idx])
                      .map(Number)
                      .filter((n: number) => !isNaN(n) && n >= 0)
                  : [],
              }));
            }
          }
          return out;
        }
      }
    } catch (_) {}
    return {};
  }, [isOpen]);

  const [customCategoryActs, setCustomCategoryActs] = useState<
    Record<QuickBoxCategory, ClinicalAct[]>
  >(() => loadCustomQuickCategoryActs(storedSubOptionsMap, storedQuickPrices));

  const [protheseSubTypeActsMap, setProtheseSubTypeActsMap] =
    useState<ProtheseSubTypeActsMap>(() =>
      loadProtheseSubTypeActsMap(
        receptionSettings?.interfaceConfig?.waitingRoom?.customProtheseSubTypeActs
      )
    );

  const [esthetiqueSubTypeActsMap, setEsthetiqueSubTypeActsMap] =
    useState<EsthetiqueSubTypeActsMap>(() =>
      loadEsthetiqueSubTypeActsMap(
        receptionSettings?.interfaceConfig?.waitingRoom
          ?.customEsthetiqueSubTypeActs
      )
    );

  useEffect(() => {
    const syncQuickActs = () => {
      if (isSelfPersistingActsRef.current) return;
      const loadedCategoryActs = loadCustomQuickCategoryActs(
        storedSubOptionsMap,
        storedQuickPrices
      );
      setCustomCategoryActs(loadedCategoryActs);
      setCustomMotifs(loadCustomQuickMotifs());
    };

    const syncProtheseActs = () => {
      setProtheseSubTypeActsMap(
        loadProtheseSubTypeActsMap(
          latestReceptionSettingsRef.current?.interfaceConfig?.waitingRoom
            ?.customProtheseSubTypeActs
        )
      );
    };

    const syncEsthetiqueActs = () => {
      setEsthetiqueSubTypeActsMap(
        loadEsthetiqueSubTypeActsMap(
          latestReceptionSettingsRef.current?.interfaceConfig?.waitingRoom
            ?.customEsthetiqueSubTypeActs
        )
      );
    };

    if (isOpen) {
      if (
        !localStorage.getItem(CUSTOM_QUICK_ACTS_STORAGE_KEY) &&
        receptionSettings?.interfaceConfig?.waitingRoom?.quickCategoryActs
      ) {
        try {
          localStorage.setItem(
            CUSTOM_QUICK_ACTS_STORAGE_KEY,
            JSON.stringify(receptionSettings.interfaceConfig.waitingRoom.quickCategoryActs)
          );
        } catch (_) {}
      }
      if (
        !localStorage.getItem(CUSTOM_QUICK_MOTIFS_STORAGE_KEY) &&
        receptionSettings?.interfaceConfig?.waitingRoom?.quickMotifs
      ) {
        try {
          localStorage.setItem(
            CUSTOM_QUICK_MOTIFS_STORAGE_KEY,
            JSON.stringify(receptionSettings.interfaceConfig.waitingRoom.quickMotifs)
          );
        } catch (_) {}
      }
      syncQuickActs();
      syncProtheseActs();
      syncEsthetiqueActs();
      setIsActsSettingsOpen(false);
    }

    window.addEventListener(QUICK_ACTS_UPDATED_EVENT, syncQuickActs);
    window.addEventListener(PROTHESE_ACTS_UPDATED_EVENT, syncProtheseActs);
    window.addEventListener(ESTHETIQUE_ACTS_UPDATED_EVENT, syncEsthetiqueActs);
    return () => {
      window.removeEventListener(QUICK_ACTS_UPDATED_EVENT, syncQuickActs);
      window.removeEventListener(PROTHESE_ACTS_UPDATED_EVENT, syncProtheseActs);
      window.removeEventListener(ESTHETIQUE_ACTS_UPDATED_EVENT, syncEsthetiqueActs);
      if (actsSaveDebounceRef.current) {
        clearTimeout(actsSaveDebounceRef.current);
        actsSaveDebounceRef.current = null;
        if (pendingServerActsSettingsRef.current) {
          const toFlush = pendingServerActsSettingsRef.current;
          pendingServerActsSettingsRef.current = null;
          fetch("/api/settings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(toFlush),
          }).catch(() => {});
        }
      }
    };
  }, [isOpen, storedSubOptionsMap, storedQuickPrices, receptionSettings]);

  // Liste des numéros de dents déduite du champ toothNumber
  const selectedTeethList = useMemo(
    () => parseSelectedTeeth(toothNumber),
    [toothNumber]
  );

  const toggleTooth = (tooth: string) => {
    const mode = isSingleToothPickerMode ? "single" : "multi";
    const nextTooth = selectToothForPicker(toothNumber, tooth, mode);
    if (isSingleToothPickerMode && nextTooth !== toothNumber) {
      setActeRealise((prev) =>
        replaceEmbeddedToothNumber(prev, toothNumber, nextTooth)
      );
    }
    setToothNumber(nextTooth);
    if (shouldClosePickerOnToothClick(mode)) {
      setIsOdontogramOpen(false);
    }
  };

  const selectWisdomTeeth = () => {
    const wisdom = ["18", "28", "38", "48"];
    const current = toothNumber
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const allPresent = wisdom.every((w) => current.includes(w));
    let updated: string[];
    if (allPresent) {
      updated = current.filter((t) => !wisdom.includes(t));
    } else {
      updated = Array.from(new Set([...current, ...wisdom]));
    }
    updated.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    setToothNumber(updated.join(", "));
  };

  const clearSelectedTeeth = () => {
    setToothNumber("");
  };

  const isGeneralAct =
    category === "Autre acte général" ||
    initialTreatment?.type === "Autre acte général";

  const isLockedSpecialty =
    isGeneralAct ||
    category === "Parodontologie" ||
    category === "Prothèse" ||
    category === "Orthodontie" ||
    category === "Esthétique";

  const canAutoEnableImplantToothPicker =
    specialtySubType === "Implant" ||
    category === "Prothèse" ||
    selectedBox === "Prothèse" ||
    initialTreatment?.type === "Prothèse" ||
    (!selectedBox &&
      !isLockedSpecialty &&
      !resolveExplicitClinicalCategory(category) &&
      !resolveExplicitClinicalCategory(initialTreatment?.type));

  const isImplantToothPickerEnabled =
    canAutoEnableImplantToothPicker &&
    isImplantContext({
      isGeneralAct,
      specialtySubType,
      initialActe,
      acteRealise,
      initialTreatment,
    });

  const implantTeethLabel = useMemo(
    () => formatImplantTeethButtonLabel(toothNumber),
    [toothNumber]
  );

  const patientToothStates = useMemo(
    () => getPatientToothStates(patient),
    [patient]
  );

  const { implantTeethSet, crownOnImplantTeethSet } = useMemo(() => {
    const patientTreatments = (treatments || []).filter((t) => {
      if (!t) return false;
      const pid = String(t.patientId || (t as any).patient_id || "");
      return !(pid && patient?.id && pid !== String(patient.id));
    });
    const extractKeys = (t: any) => normalizeToothKeys(t);
    return {
      implantTeethSet: collectImplantTeethSet(patientTreatments, extractKeys),
      crownOnImplantTeethSet: collectCrownOnImplantTeethSet(
        patientTreatments,
        extractKeys
      ),
    };
  }, [treatments, patient?.id]);

  const isProtheseTotaleContext =
    specialtySubType === "Prothèse totale" ||
    (category === "Prothèse" &&
      Boolean(initialTreatment) &&
      /totale|total|\bpac\b|compl[èe]te|طقم كامل/i.test(
        `${initialTreatment?.description || ""} ${initialTreatment?.acte_realise || ""}`
      ));

  const isImplantOnlyContext = isImplantModalContext({
    isGeneralAct,
    specialtySubType,
    initialActe,
    acteRealise,
    initialTreatment,
    category,
    selectedBox,
  });

  const isProthesePartielleContext = isProthesePartielleModalContext({
    isGeneralAct,
    category,
    specialtySubType,
    initialTreatment,
  });

  const isBridgeContext = isBridgeModalContext({
    isGeneralAct,
    category,
    specialtySubType,
    initialTreatment,
  });

  const isSingleToothPickerMode =
    !isGeneralAct && !isImplantToothPickerEnabled && !isBridgeContext;

  const normalizedActForCrown = (acteRealise || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const isCurrentActCrownOnImplant =
    classifyImplantActIconKind(acteRealise) === "crown_on_implant" ||
    (isImplantOnlyContext &&
      /\b(couronnes?|bridges?)\b/i.test(normalizedActForCrown) &&
      !/\b(preparation|descelle|descellement|demontage|depose)\b/i.test(
        normalizedActForCrown
      ));

  const activeEsthetiqueSubType: EsthetiqueSubTypeKey | null = (() => {
    if (
      specialtySubType &&
      (ESTHETIQUE_SUBTYPE_KEYS as readonly string[]).includes(specialtySubType)
    ) {
      return specialtySubType as EsthetiqueSubTypeKey;
    }
    if (category === "Esthétique" && initialTreatment) {
      const desc = (initialTreatment.description || "").trim();
      if ((ESTHETIQUE_SUBTYPE_KEYS as readonly string[]).includes(desc)) {
        return desc as EsthetiqueSubTypeKey;
      }
      const txt = `${desc} ${initialTreatment.acte_realise || ""}`.toLowerCase();
      if (/facette|veneer|lumineer|wax-up|mock-up/.test(txt)) return "Facette";
      if (/blanchiment|éclaircissement|eclaircissement|goutti[èe]re/.test(txt)) {
        return "Blanchiment";
      }
      if (/bijou|strass|cristal|diamant/.test(txt)) return "Bijou dentaire";
      if (/gingivoplastie|d[ée]pigmentation|sourire gingival|[ée]longation coronaire/.test(txt)) {
        return "Gingivoplastie";
      }
      if (/composite|diast[èe]me|stratification|micro-abrasion|infiltration|coronoplastie|ant[ée]rieure/.test(txt)) {
        return "Composite esthétique";
      }
    }
    return null;
  })();

  const initialDetectedCat = initialTreatment
    ? resolveExplicitClinicalCategory(initialTreatment.type) ||
      detectActCategory(
        initialTreatment.acte_realise || initialTreatment.type || "",
        initialTreatment.type || category
      )
    : null;
  const isInitialImplantProthese =
    Boolean(initialTreatment) &&
    initialTreatment?.type !== "Couronne" &&
    (category === "Prothèse" || initialTreatment?.type === "Prothèse") &&
    isImplantContext({
      isGeneralAct,
      specialtySubType,
      initialActe,
      acteRealise: initialTreatment?.acte_realise || "",
      initialTreatment,
    });
  const isInitialOtherSpecialty =
    initialTreatment?.type !== "Couronne" &&
    (isInitialImplantProthese ||
      initialDetectedCat === "Parodontologie" ||
      initialDetectedCat === "Prothèse" ||
      initialDetectedCat === "Orthodontie" ||
      initialDetectedCat === "Esthétique");

  const treatmentsRef = useRef(treatments);
  treatmentsRef.current = treatments;
  const patientRef = useRef(patient);
  patientRef.current = patient;

  useEffect(() => {
    if (!isOpen) return;

    setShowDeleteConfirm(false);
    setPostSaveTreatment(null);
    setPostSaveStatus(null);
    setIsSavingPostSave(false);
    setIsOdontogramOpen(false);
    setRightPanelMode("none");
    setIsActSearching(false);
    setIsMotifSearching(false);
    setIsProchainRdvSearching(false);
    setActiveCustomSectionKey(null);
    setCustomSectionCategoryOverride(null);
    setIsCustomMaterialInputOpen(false);
    setOpenCoiffageInput(null);
    setErrorMessage("");
    setDoctorSelectionError("");
    setIsSubmitting(false);

    const getToothMatchingTreatments = (targetToothStr: string, excludeId?: string) => {
      if (forceNewGroup && !initialTreatment) return [];
      const targetKey = normalizeToothKeys({ toothNumber: targetToothStr }).join(",");
      if (!targetKey || isGeneralAct) return [];
      const currentPatientId = patientRef.current?.id;
      const matchesTooth = (treatmentsRef.current || []).filter((t) => {
        if (!t) return false;
        if (excludeId && String(t.id) === String(excludeId)) return false;
        const pid = String(t.patientId || (t as any).patient_id || "");
        if (pid && currentPatientId && pid !== String(currentPatientId)) return false;
        return normalizeToothKeys(t).join(",") === targetKey;
      });
      if (initialTreatment) {
        return findActSiblingTreatments({
          sourceTreatment: initialTreatment,
          allTreatments: treatmentsRef.current || [],
          patientId: currentPatientId,
        });
      }
      if (targetGroupId === "__legacy__") {
        return matchesTooth.filter((t) => !t.groupId || !String(t.groupId).trim());
      }
      if (targetGroupId) {
        return matchesTooth.filter(
          (t) => String(t.groupId || t.id).trim() === String(targetGroupId).trim()
        );
      }
      return matchesTooth;
    };

    const loadedQuickForParse = loadCustomQuickCategoryActs(
      storedSubOptionsMap,
      storedQuickPrices
    );
    const loadedProtheseForParse = loadProtheseSubTypeActsMap(
      latestReceptionSettingsRef.current?.interfaceConfig?.waitingRoom
        ?.customProtheseSubTypeActs
    );
    const loadedEsthetiqueForParse = loadEsthetiqueSubTypeActsMap(
      latestReceptionSettingsRef.current?.interfaceConfig?.waitingRoom
        ?.customEsthetiqueSubTypeActs
    );
    const parseInitialActs = (rawAct: string): string[] => {
      const trimmed = (rawAct || "").trim();
      if (!trimmed) return [];
      const pool = [
        ...loadedQuickForParse["Visite et urgence"],
        ...loadedQuickForParse["Soin dentaire"],
        ...loadedQuickForParse.Chirurgie,
        ...loadedQuickForParse.Couronne,
        ...loadedProtheseForParse["Prothèse totale"],
        ...loadedProtheseForParse["Prothèse partielle"],
        ...loadedProtheseForParse.Bridge,
        ...loadedProtheseForParse.Implant,
        ...loadedEsthetiqueForParse.Facette,
        ...loadedEsthetiqueForParse.Blanchiment,
        ...loadedEsthetiqueForParse["Composite esthétique"],
        ...loadedEsthetiqueForParse["Bijou dentaire"],
        ...loadedEsthetiqueForParse.Gingivoplastie,
        ...PROTHESE_TOTALE_ALL_STEPS,
        ...PROTHESE_PARTIELLE_ALL_ACTS,
        ...BRIDGE_ALL_ACTS,
        ...IMPLANT_ALL_ACTS,
        ...ALL_CLINICAL_ACTS,
      ];
      const knownPoolNames = new Set(
        pool.map((a) => a.name.toLowerCase().trim()).filter(Boolean)
      );
      return parseJoinedClinicalActs(
        trimmed,
        pool.map((a) => a.name)
      ).filter(
        (name) =>
          knownPoolNames.has(name.toLowerCase().trim()) ||
          isCustomMaterialActName(name) ||
          isCustomDefinitiveCrownActName(name) ||
          isCoiffageActName(name)
      );
    };

    if (initialTreatment) {
      const initTeethStr = (initialTreatment.toothNumber || []).join(", ");
      const initActVal = initialTreatment.acte_realise || initialTreatment.type || "";
      const parsedInitActs = parseInitialActs(initActVal);
      const initCustomPart = parsedInitActs.find((n) => isCustomMaterialActName(n));
      const initCustomCrownPart = parsedInitActs.find((n) =>
        isCustomDefinitiveCrownActName(n)
      );
      const initDirectCoiffage = parsedInitActs.find(
        (n) => getCoiffageKind(n) === "direct"
      );
      const initIndirectCoiffage = parsedInitActs.find(
        (n) => getCoiffageKind(n) === "indirect"
      );
      setToothNumber(initTeethStr);
      setActeRealise(initActVal);
      setSelectedActNames(parsedInitActs);
      setCustomMaterialName(initCustomPart ? extractCustomMaterialLabel(initCustomPart) : "");
      setCustomDefinitiveCrownName(
        initCustomCrownPart
          ? extractCustomDefinitiveCrownLabel(initCustomCrownPart)
          : ""
      );
      setCoiffageMaterials({
        direct: initDirectCoiffage
          ? extractCoiffageMaterialLabel(initDirectCoiffage)
          : "",
        indirect: initIndirectCoiffage
          ? extractCoiffageMaterialLabel(initIndirectCoiffage)
          : "",
      });
      setPrice(initialTreatment.price !== undefined ? initialTreatment.price : "");
      setHasManuallyEditedPrice(false);
      const initIsFree =
        Boolean(initialTreatment.isFree) &&
        Number(initialTreatment.price ?? 0) === 0;
      setIsFreeSelected(initIsFree);
      setPaid(initialTreatment.paid !== undefined ? initialTreatment.paid : "");
      setHasManuallyEditedPaid(true);

      const otherToothTxs = getToothMatchingTreatments(initTeethStr, initialTreatment.id);
      const combinedToothSummary = getPatientCreditSummary([
        ...otherToothTxs,
        initialTreatment,
      ]);
      const initBudget = Number(initialTreatment.globalEstimatedPrice || 0);
      const resolvedToothTotal =
        combinedToothSummary.totalPrice > 0
          ? combinedToothSummary.totalPrice
          : initBudget > 0
          ? initBudget
          : initialTreatment.price !== undefined
          ? initialTreatment.price
          : "";
      const hasCustomOrMultiBudget =
        otherToothTxs.length > 0 ||
        isVersementTreatment(initialTreatment) ||
        (initBudget > 0 && initBudget !== Number(initialTreatment.price || 0));
      setToothTotalPrice(resolvedToothTotal);
      setIsToothTotalFreeSelected(initIsFree && Number(resolvedToothTotal || 0) === 0);
      setHasManuallyEditedToothTotal(hasCustomOrMultiBudget);

      setObservation(initialTreatment.observation || "");
      setMotifConsultation(
        initialTreatment.motifConsultation || initialTreatment.motif || ""
      );
      setActCompletionStatus(null);
      setProchainRdv(initialTreatment.prochainRdv || "");
      setDate(
        initialTreatment.date
          ? initialTreatment.date.split("T")[0]
          : new Date().toISOString().split("T")[0]
      );
      const isInitImplantProthese =
        !isGeneralAct &&
        initialTreatment.type !== "Couronne" &&
        (specialtySubType === "Implant" ||
          category === "Prothèse" ||
          initialTreatment.type === "Prothèse") &&
        isImplantContext({
          isGeneralAct,
          specialtySubType,
          initialActe,
          acteRealise: initActVal,
          initialTreatment,
        });
      const detected =
        initialTreatment.type === "Couronne"
          ? "Couronne"
          : isInitImplantProthese
          ? "Prothèse"
          : resolveExplicitClinicalCategory(initialTreatment.type) ||
            detectActCategory(
              initialTreatment.acte_realise || initialTreatment.type || "",
              initialTreatment.type || category
            );
      setSelectedBox(
        detected === "Urgence" || detected === "Visite" ? "Visite et urgence" : detected
      );
      setSelectedPerformingDoctor(
        initialTreatment.doctor
          ? {
              doctor: initialTreatment.doctor,
              ...(initialTreatment.doctorId ? { doctorId: initialTreatment.doctorId } : {}),
            }
          : null
      );
    } else {
      setSelectedPerformingDoctor(null);
      const initTeethStr = initialToothNumber || "";
      const parsedInitActs = parseInitialActs(initialActe || "");
      const initCustomPart = parsedInitActs.find((n) => isCustomMaterialActName(n));
      const initCustomCrownPart = parsedInitActs.find((n) =>
        isCustomDefinitiveCrownActName(n)
      );
      const initDirectCoiffage = parsedInitActs.find(
        (n) => getCoiffageKind(n) === "direct"
      );
      const initIndirectCoiffage = parsedInitActs.find(
        (n) => getCoiffageKind(n) === "indirect"
      );
      setToothNumber(initTeethStr);
      setActeRealise(initialActe || "");
      setSelectedActNames(parsedInitActs);
      setCustomMaterialName(initCustomPart ? extractCustomMaterialLabel(initCustomPart) : "");
      setCustomDefinitiveCrownName(
        initCustomCrownPart
          ? extractCustomDefinitiveCrownLabel(initCustomCrownPart)
          : ""
      );
      setCoiffageMaterials({
        direct: initDirectCoiffage
          ? extractCoiffageMaterialLabel(initDirectCoiffage)
          : "",
        indirect: initIndirectCoiffage
          ? extractCoiffageMaterialLabel(initIndirectCoiffage)
          : "",
      });
      let initialAutoPrice: number | "" = "";
      if (initialActe) {
        const cleanInit = initialActe.toLowerCase().trim();
        const loadedQuick = loadCustomQuickCategoryActs(
          storedSubOptionsMap,
          storedQuickPrices
        );
        const allQuick = [
          ...loadedQuick["Visite et urgence"],
          ...loadedQuick["Soin dentaire"],
          ...loadedQuick.Chirurgie,
          ...loadedQuick.Couronne,
        ];
        const matched =
          allQuick.find((a) => a.name.toLowerCase().trim() === cleanInit) ||
          ALL_CLINICAL_ACTS.find((a) => a.name.toLowerCase().trim() === cleanInit);
        if (matched) {
          const uniquePrices = Array.from(
            new Set(
              (matched.prices || []).filter(
                (n) => typeof n === "number" && !isNaN(n) && n >= 0
              )
            )
          );
          if (uniquePrices.length === 1) {
            initialAutoPrice = uniquePrices[0];
          }
        }
      }
      setPrice(initialAutoPrice);
      setHasManuallyEditedPrice(false);
      setIsFreeSelected(false);
      setIsToothTotalFreeSelected(false);
      setPaid(initialAutoPrice !== "" && isDoctorCollector ? initialAutoPrice : "");
      setHasManuallyEditedPaid(false);

      const existingToothTxs = getToothMatchingTreatments(initTeethStr);
      if (existingToothTxs.length > 0) {
        const existingSummary = getPatientCreditSummary(existingToothTxs);
        if (existingSummary.totalPrice > 0) {
          setToothTotalPrice(existingSummary.totalPrice);
          setHasManuallyEditedToothTotal(true);
        } else {
          setToothTotalPrice(initialAutoPrice);
          setHasManuallyEditedToothTotal(false);
        }
      } else {
        setToothTotalPrice(initialAutoPrice);
        setHasManuallyEditedToothTotal(false);
      }

      const existingMotif =
        existingToothTxs
          .map((t) => (t.motifConsultation || t.motif || "").trim())
          .find(Boolean) || "";
      setObservation("");
      setMotifConsultation(existingMotif);
      setActCompletionStatus(null);
      setProchainRdv("");
      setDate(new Date().toISOString().split("T")[0]);

      if (isLockedSpecialty) {
        setSelectedBox(category as ClinicalCategory);
        const hasDedicatedSubType =
          !isGeneralAct &&
          !initialActe &&
          (specialtySubType === "Prothèse totale" ||
            specialtySubType === "Prothèse partielle" ||
            specialtySubType === "Bridge" ||
            specialtySubType === "Implant" ||
            (ESTHETIQUE_SUBTYPE_KEYS as readonly string[]).includes(
              specialtySubType || ""
            ));
        if (
          hasDedicatedSubType &&
          typeof window !== "undefined" &&
          window.innerWidth >= 1024
        ) {
          setRightPanelMode("acts");
        }
      } else if (initialActe) {
        const detectedInit = detectActCategory(
          initialActe,
          category || "Soin dentaire"
        );
        setSelectedBox(
          detectedInit === "Urgence" || detectedInit === "Visite"
            ? "Visite et urgence"
            : detectedInit
        );
      } else {
        setSelectedBox(null);
      }
    }
  }, [
    isOpen,
    initialTreatment,
    initialToothNumber,
    initialActe,
    category,
    specialtySubType,
    isLockedSpecialty,
    isInitialOtherSpecialty,
    storedSubOptionsMap,
    storedQuickPrices,
    isDoctorCollector,
    isGeneralAct,
    targetGroupId,
    forceNewGroup,
  ]);

  useEffect(() => {
    if (!isOpen || !isOdontogramOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setIsOdontogramOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, isOdontogramOpen]);

  // Liste des actes pour la case sélectionnée (fusionnée avec les personnalisations locales)
  const actsForSelectedBox = useMemo<ClinicalAct[]>(() => {
    if (!selectedBox) return [];
    if (selectedBox === "Urgence" || selectedBox === "Visite") {
      return (customCategoryActs["Visite et urgence"] || []).filter(
        (a) => a.name.trim().length > 0
      );
    }
    if (
      selectedBox === "Visite et urgence" ||
      selectedBox === "Soin dentaire" ||
      selectedBox === "Chirurgie" ||
      selectedBox === "Couronne"
    ) {
      return (customCategoryActs[selectedBox] || []).filter(
        (a) => a.name.trim().length > 0
      );
    }

    if (selectedBox === "Prothèse" && isProtheseTotaleContext) {
      return (protheseSubTypeActsMap["Prothèse totale"] || []).map((a) => ({
        name: a.name,
        category: "Prothèse",
        defaultPrice: a.defaultPrice,
        prices: a.prices,
        protheseGroup: a.group,
      }));
    }

    if (selectedBox === "Prothèse" && isProthesePartielleContext) {
      return (protheseSubTypeActsMap["Prothèse partielle"] || []).map((a) => ({
        name: a.name,
        category: "Prothèse",
        defaultPrice: a.defaultPrice,
        prices: a.prices,
        protheseGroup: a.group,
      }));
    }

    if (selectedBox === "Prothèse" && isBridgeContext) {
      return (protheseSubTypeActsMap.Bridge || []).map((a) => ({
        name: a.name,
        category: "Prothèse",
        defaultPrice: a.defaultPrice,
        prices: a.prices,
        protheseGroup: a.group,
      }));
    }

    if (selectedBox === "Prothèse" && isImplantOnlyContext) {
      return (protheseSubTypeActsMap.Implant || []).map((a) => ({
        name: a.name,
        category: "Prothèse",
        defaultPrice: a.defaultPrice,
        prices: a.prices,
        protheseGroup: a.group,
      }));
    }

    if (selectedBox === "Esthétique" && activeEsthetiqueSubType) {
      return (
        esthetiqueSubTypeActsMap[activeEsthetiqueSubType] ||
        ESTHETIQUE_SUBTYPE_ACTS[activeEsthetiqueSubType]
      );
    }

    const baseActs = ALL_CLINICAL_ACTS.filter((a) => a.category === selectedBox);
    const subKeyMap: Partial<Record<ClinicalCategory, string>> = {
      Parodontologie: "parodontologie",
      Prothèse: "prothese",
      Orthodontie: "orthodontie",
      Esthétique: "esthetique",
    };
    const subKey = subKeyMap[selectedBox];
    const customList = subKey ? storedSubOptionsMap[subKey] || [] : [];

    const merged = baseActs.map((act) => {
      const customMatch = customList.find(
        (c) => c.label.toLowerCase().trim() === act.name.toLowerCase().trim()
      );
      if (customMatch && customMatch.prices.length > 0) {
        const nonZero = customMatch.prices.filter((p) => p > 0);
        if (nonZero.length > 0) {
          return {
            ...act,
            prices: customMatch.prices,
            defaultPrice: nonZero[0],
          };
        }
      }
      return act;
    });

    customList.forEach((c) => {
      if (
        c.label &&
        !merged.some((m) => m.name.toLowerCase().trim() === c.label.toLowerCase().trim())
      ) {
        const validPrices = c.prices.filter((p) => p >= 0);
        merged.push({
          name: c.label,
          category: selectedBox,
          defaultPrice: validPrices[0] ?? 0,
          prices: validPrices.length > 0 ? validPrices : storedQuickPrices.slice(0, 5),
        });
      }
    });

    return merged;
  }, [
    selectedBox,
    isProtheseTotaleContext,
    isProthesePartielleContext,
    isBridgeContext,
    isImplantOnlyContext,
    activeEsthetiqueSubType,
    customCategoryActs,
    protheseSubTypeActsMap,
    esthetiqueSubTypeActsMap,
    storedSubOptionsMap,
    storedQuickPrices,
  ]);

  const filteredActsForSelectedBox = actsForSelectedBox;

  type SidePanelTone = "rose" | "teal" | "emerald" | "sky" | "amber" | "indigo";
  type CustomActSectionKey =
    | "endodontie"
    | "soin_definitif"
    | "reconstruction_complexe"
    | "extraction"
    | "visite"
    | "urgence"
    | "couronne"
    | "implant"
    | "couronne_implant"
    | "prothese_totale_etapes"
    | "prothese_totale_suivi"
    | "prothese_partielle"
    | "prothese_partielle_suivi"
    | "bridge"
    | "bridge_suivi"
    | "esthetique_col1"
    | "esthetique_col2"
    | "specialty_col1"
    | "specialty_col2";
  type SideActsSection = {
    title: string;
    tone: SidePanelTone;
    headerToneClass?: string;
    acts: ClinicalAct[];
    customInputKey?: CustomActSectionKey;
    customCategory?: ClinicalCategory;
  };

  const sideActsColumns = useMemo<SideActsSection[][]>(() => {
    const normalizedBox =
      selectedBox === "Urgence" || selectedBox === "Visite"
        ? "Visite et urgence"
        : selectedBox;

    if (normalizedBox === "Chirurgie") {
      return actsForSelectedBox.length > 0
        ? [
            [
              {
                title: l === "ar" ? "قلع" : "Extraction",
                tone: "rose",
                acts: filteredActsForSelectedBox,
                customInputKey: "extraction",
                customCategory: "Chirurgie",
              },
            ],
          ]
        : [];
    }

    if (normalizedBox === "Couronne") {
      const implantSourceActs: ClinicalAct[] = (protheseSubTypeActsMap.Implant || []).map((a) => ({
        name: a.name,
        category: "Prothèse",
        defaultPrice: a.defaultPrice,
        prices: a.prices,
        protheseGroup: a.group,
      }));
      const implantActs = implantSourceActs.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "main"
          : IMPLANT_CHIRURGIE_ACT_NAMES.has(a.name.toLowerCase())
      );
      const couronneImplantActs = implantSourceActs.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "followup"
          : IMPLANT_COURONNE_ACT_NAMES.has(a.name.toLowerCase())
      );
      const cols: SideActsSection[][] = [];
      if (implantActs.length > 0) {
        cols.push([
          {
            title: "Implant",
            tone: "teal",
            acts: implantActs,
            customInputKey: "implant",
            customCategory: "Prothèse",
          },
        ]);
      }
      if (couronneImplantActs.length > 0) {
        cols.push([
          {
            title: "Couronne sur implant",
            tone: "indigo",
            acts: couronneImplantActs,
            customInputKey: "couronne_implant",
            customCategory: "Prothèse",
          },
        ]);
      }
      return cols;
    }

    if (normalizedBox === "Prothèse" && isProtheseTotaleContext) {
      const mainSteps = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "main"
          : PROTHESE_TOTALE_MAIN_STEP_NAMES.has(a.name.toLowerCase())
      );
      const followupSteps = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "followup"
          : !PROTHESE_TOTALE_MAIN_STEP_NAMES.has(a.name.toLowerCase())
      );
      const cols: SideActsSection[][] = [];
      if (mainSteps.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Étapes — Prothèse totale",
            tone: "sky",
            acts: mainSteps,
            customInputKey: "prothese_totale_etapes",
            customCategory: "Prothèse",
          },
        ]);
      }
      if (followupSteps.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Suivi et retouches",
            tone: "indigo",
            acts: followupSteps,
            customInputKey: "prothese_totale_suivi",
            customCategory: "Prothèse",
          },
        ]);
      }
      return cols;
    }

    if (normalizedBox === "Prothèse" && isProthesePartielleContext) {
      const mainSteps = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "main"
          : PROTHESE_PARTIELLE_MAIN_ACT_NAMES.has(a.name.toLowerCase())
      );
      const followupSteps = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "followup"
          : !PROTHESE_PARTIELLE_MAIN_ACT_NAMES.has(a.name.toLowerCase())
      );
      const cols: SideActsSection[][] = [];
      if (mainSteps.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Prothèse partielle (PAP)",
            tone: "indigo",
            acts: mainSteps,
            customInputKey: "prothese_partielle",
            customCategory: "Prothèse",
          },
        ]);
      }
      if (followupSteps.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Suivi & Réparations (PAP)",
            tone: "sky",
            acts: followupSteps,
            customInputKey: "prothese_partielle_suivi",
            customCategory: "Prothèse",
          },
        ]);
      }
      return cols;
    }

    if (normalizedBox === "Prothèse" && isBridgeContext) {
      const mainSteps = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "main"
          : BRIDGE_MAIN_ACT_NAMES.has(a.name.toLowerCase())
      );
      const followupSteps = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "followup"
          : !BRIDGE_MAIN_ACT_NAMES.has(a.name.toLowerCase())
      );
      const cols: SideActsSection[][] = [];
      if (mainSteps.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Bridge — Prothèse fixée",
            tone: "indigo",
            acts: mainSteps,
            customInputKey: "bridge",
            customCategory: "Prothèse",
          },
        ]);
      }
      if (followupSteps.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Piliers & Suivi (Bridge)",
            tone: "sky",
            acts: followupSteps,
            customInputKey: "bridge_suivi",
            customCategory: "Prothèse",
          },
        ]);
      }
      return cols;
    }

    if (normalizedBox === "Prothèse" && isImplantOnlyContext) {
      const implantActs = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "main"
          : IMPLANT_CHIRURGIE_ACT_NAMES.has(a.name.toLowerCase())
      );
      const couronneImplantActs = filteredActsForSelectedBox.filter((a) =>
        a.protheseGroup
          ? a.protheseGroup === "followup"
          : IMPLANT_COURONNE_ACT_NAMES.has(a.name.toLowerCase())
      );
      const cols: SideActsSection[][] = [];
      if (implantActs.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Implant",
            tone: "teal",
            acts: implantActs,
            customInputKey: "implant",
            customCategory: "Prothèse",
          },
        ]);
      }
      if (couronneImplantActs.length > 0 || !isActSearching) {
        cols.push([
          {
            title: "Couronne sur implant",
            tone: "indigo",
            acts: couronneImplantActs,
            customInputKey: "couronne_implant",
            customCategory: "Prothèse",
          },
        ]);
      }
      return cols;
    }

    if (normalizedBox === "Esthétique" && activeEsthetiqueSubType) {
      const toneMap: Record<EsthetiqueSubTypeKey, SidePanelTone> = {
        Facette: "amber",
        Blanchiment: "sky",
        "Composite esthétique": "emerald",
        "Bijou dentaire": "rose",
        Gingivoplastie: "indigo",
      };
      const tone = toneMap[activeEsthetiqueSubType];
      const sectionTitle = `Actes — ${activeEsthetiqueSubType}`;
      if (filteredActsForSelectedBox.length > 4) {
        const mid = Math.ceil(filteredActsForSelectedBox.length / 2);
        return [
          [
            {
              title: sectionTitle,
              tone,
              acts: filteredActsForSelectedBox.slice(0, mid),
              customInputKey: "esthetique_col1",
              customCategory: "Esthétique",
            },
          ],
          [
            {
              title: sectionTitle,
              tone,
              acts: filteredActsForSelectedBox.slice(mid),
              customInputKey: "esthetique_col2",
              customCategory: "Esthétique",
            },
          ],
        ];
      }
      return filteredActsForSelectedBox.length > 0 || !isActSearching
        ? [
            [
              {
                title: sectionTitle,
                tone,
                acts: filteredActsForSelectedBox,
                customInputKey: "esthetique_col1",
                customCategory: "Esthétique",
              },
            ],
          ]
        : [];
    }

    if (normalizedBox === "Soin dentaire") {
      const hasEndo = actsForSelectedBox.some(
        (a) => resolveSoinGroup(a) === "endodontie"
      );
      const hasSoinDefinitif = actsForSelectedBox.some(
        (a) =>
          resolveSoinGroup(a) === "soin_definitif" &&
          !isCuretagePansementActName(a.name)
      );
      const hasReconstruction = actsForSelectedBox.some(
        (a) => resolveSoinGroup(a) === "reconstruction_complexe"
      );
      const allCouronneActs = (customCategoryActs.Couronne || []).filter(
        (a) => a.name.trim().length > 0
      );
      const endoActs = filteredActsForSelectedBox.filter(
        (a) => resolveSoinGroup(a) === "endodontie"
      );
      const soinDefinitifActs = filteredActsForSelectedBox.filter(
        (a) =>
          resolveSoinGroup(a) === "soin_definitif" &&
          !isCuretagePansementActName(a.name)
      );
      const reconstructionActs = filteredActsForSelectedBox.filter(
        (a) => resolveSoinGroup(a) === "reconstruction_complexe"
      );
      const couronneActs = allCouronneActs;
      const cols: SideActsSection[][] = [];
      if (hasSoinDefinitif || soinDefinitifActs.length > 0) {
        cols.push([
          {
            title:
              l === "ar"
                ? "علاج نهائي"
                : l === "en"
                ? "Restorative Care"
                : "Soins définitifs",
            tone: "emerald",
            headerToneClass: "bg-[#339bc9] text-white border-emerald-700",
            acts: soinDefinitifActs,
            customCategory: "Soin dentaire",
          },
        ]);
      }
      if (hasEndo || endoActs.length > 0) {
        cols.push([
          {
            title: l === "ar" ? "علاج الجذور" : l === "en" ? "Endodontics" : "Endodontie",
            tone: "teal",
            headerToneClass: "bg-[#d46868] text-white border-teal-700",
            acts: endoActs,
            customCategory: "Soin dentaire",
          },
        ]);
      }
      if (
        hasReconstruction ||
        reconstructionActs.length > 0 ||
        allCouronneActs.length > 0 ||
        couronneActs.length > 0
      ) {
        const reconstructionAndCouronneCol: SideActsSection[] = [];
        if (hasReconstruction || reconstructionActs.length > 0) {
          reconstructionAndCouronneCol.push({
            title: "Reconstruction complexe",
            tone: "indigo",
            headerToneClass: "bg-[#8f83db] text-white border-indigo-700",
            acts: reconstructionActs,
            customCategory: "Soin dentaire",
          });
        }
        if (allCouronneActs.length > 0 || couronneActs.length > 0) {
          reconstructionAndCouronneCol.push({
            title: "Couronne",
            tone: "indigo",
            headerToneClass: "bg-[#49c980] text-white border-[#0b8920]",
            acts: couronneActs,
            customCategory: "Couronne",
          });
        }
        cols.push(reconstructionAndCouronneCol);
      }
      return cols;
    }

    if (normalizedBox === "Visite et urgence") {
      const hasVisite = actsForSelectedBox.some(
        (act) => resolveVisiteUrgenceGroup(act) === "visite"
      );
      const hasUrgence = actsForSelectedBox.some(
        (act) => resolveVisiteUrgenceGroup(act) === "urgence"
      );
      const visiteActs = filteredActsForSelectedBox.filter(
        (act) => resolveVisiteUrgenceGroup(act) === "visite"
      );
      const urgenceActs = filteredActsForSelectedBox.filter(
        (act) => resolveVisiteUrgenceGroup(act) === "urgence"
      );
      const cols: SideActsSection[][] = [];
      if (hasVisite || visiteActs.length > 0) {
        cols.push([
          {
            title: l === "ar" ? "كشف" : l === "en" ? "Visit" : "Visite",
            tone: "sky",
            acts: visiteActs,
            customInputKey: "visite",
            customCategory: "Visite",
          },
        ]);
      }
      if (hasUrgence || urgenceActs.length > 0) {
        cols.push([
          {
            title: l === "ar" ? "طوارئ" : l === "en" ? "Emergency" : "Urgence",
            tone: "amber",
            acts: urgenceActs,
            customInputKey: "urgence",
            customCategory: "Urgence",
          },
        ]);
      }
      return cols;
    }

    const boxLabel = normalizedBox
      ? getCategoryDisplayLabel(normalizedBox)
      : l === "ar"
      ? "الإجراءات"
      : l === "en"
      ? "Procedures"
      : "Actes";
    if (filteredActsForSelectedBox.length > 3) {
      const mid = Math.ceil(filteredActsForSelectedBox.length / 2);
      return [
        [
          {
            title: boxLabel,
            tone: "indigo",
            acts: filteredActsForSelectedBox.slice(0, mid),
            customInputKey: "specialty_col1",
            customCategory: normalizedBox || undefined,
          },
        ],
        [
          {
            title: boxLabel,
            tone: "indigo",
            acts: filteredActsForSelectedBox.slice(mid),
            customInputKey: "specialty_col2",
            customCategory: normalizedBox || undefined,
          },
        ],
      ];
    }
    return filteredActsForSelectedBox.length > 0 || !isActSearching
      ? [
          [
            {
              title: boxLabel,
              tone: "indigo",
              acts: filteredActsForSelectedBox,
              customInputKey: "specialty_col1",
              customCategory: normalizedBox || undefined,
            },
          ],
        ]
      : [];
  }, [
    selectedBox,
    isProtheseTotaleContext,
    isProthesePartielleContext,
    isBridgeContext,
    isImplantOnlyContext,
    activeEsthetiqueSubType,
    actsForSelectedBox,
    filteredActsForSelectedBox,
    customCategoryActs.Couronne,
    protheseSubTypeActsMap.Implant,
    l,
  ]);

  const sideActsColumnCount = Math.max(1, sideActsColumns.length);

  const sideTemporaryCuretageActs = useMemo<ClinicalAct[]>(() => {
    if (selectedBox !== "Soin dentaire") return [];
    return filteredActsForSelectedBox.filter((a) =>
      isCuretagePansementActName(a.name)
    );
  }, [selectedBox, filteredActsForSelectedBox]);

  const sideMotifsSplit = useMemo(() => {
    const leftList = isGeneralAct
      ? customMotifs.generalSymptomes
      : customMotifs.symptomes;
    const rightList = isGeneralAct
      ? customMotifs.generalDemandes
      : customMotifs.demandes;

    const normalizeMotif = (val: string) =>
      val
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();

    const query = isMotifSearching ? normalizeMotif(motifConsultation) : "";
    const tokens = query ? query.split(/\s+/).filter(Boolean) : [];
    const matchesQuery = (label: string) => {
      if (tokens.length === 0) return true;
      const hay = normalizeMotif(label);
      return tokens.every((tok) => hay.includes(tok));
    };

    const leftMotifs = leftList.filter(matchesQuery);
    const rightMotifs = rightList.filter(matchesQuery);
    const allMotifs = [...leftMotifs, ...rightMotifs];

    return {
      leftTitle: isGeneralAct ? "Symptômes & Soins" : "Symptômes",
      rightTitle:
        leftMotifs.length > 0 && rightMotifs.length > 0
          ? "Demandes & Suivi"
          : "Motif de consultation",
      leftMotifs:
        leftMotifs.length > 0 && rightMotifs.length > 0 ? leftMotifs : [],
      rightMotifs:
        leftMotifs.length > 0 && rightMotifs.length > 0 ? rightMotifs : allMotifs,
      allMotifs,
    };
  }, [isGeneralAct, isMotifSearching, motifConsultation, customMotifs]);

  const hasTwoSideMotifsColumns =
    sideMotifsSplit.leftMotifs.length > 0 &&
    sideMotifsSplit.rightMotifs.length > 0;

  const isToothPreviewEnabled = !isGeneralAct && !isProtheseTotaleContext;

  const activeSideColumnCount =
    rightPanelMode === "motifs"
      ? hasTwoSideMotifsColumns
        ? 2
        : 1
      : rightPanelMode === "prochainRdv"
      ? 1
      : rightPanelMode === "acts" && !isGeneralAct
      ? sideActsColumnCount
      : 1;

  useLayoutEffect(() => {
    const isActsSideActive = rightPanelMode === "acts" && !isGeneralAct;
    const isMotifsSideActive = rightPanelMode === "motifs";
    const isProchainRdvSideActive = rightPanelMode === "prochainRdv";
    if (
      !isOpen ||
      postSaveTreatment ||
      (!isActsSideActive &&
        !isMotifsSideActive &&
        !isProchainRdvSideActive &&
        !isToothPreviewEnabled)
    ) {
      setActsSideLayout(null);
      return;
    }

    const updateSideLayout = () => {
      const rect = modalCardRef.current?.getBoundingClientRect();
      if (!rect) return;
      const wrapperRect = embedded
        ? sectionWrapperRef.current?.getBoundingClientRect()
        : null;
      if (embedded && !wrapperRect) return;
      const containerLeft = wrapperRect ? wrapperRect.left : 0;
      const containerTop = wrapperRect ? wrapperRect.top : 0;
      const containerWidth = wrapperRect ? wrapperRect.width : window.innerWidth;
      const containerHeight = wrapperRect ? wrapperRect.height : window.innerHeight;
      const cardRightRel = rect.right - containerLeft;
      const cardTopRel = rect.top - containerTop;
      const cardBottomRel = rect.bottom - containerTop;
      const colCount = activeSideColumnCount;
      const gap = 14;
      const colGap = 12;
      const margin = 12;
      const availRight = Math.floor(containerWidth - cardRightRel - margin - gap);
      const minColW = 165;
      const maxColW = 280;
      const refColCount = Math.max(3, colCount);
      const standardColWidth = Math.min(
        maxColW,
        Math.max(
          minColW,
          Math.floor((availRight - colGap * (refColCount - 1)) / refColCount)
        )
      );
      const requiredWidth =
        colCount > 1 ? minColW * colCount + colGap * (colCount - 1) : 200;
      const useSideColumns = compactHorizontal ? false : availRight >= requiredWidth;
      const multiColWidth = Math.min(
        maxColW,
        Math.max(
          minColW,
          Math.floor((availRight - colGap * Math.max(0, colCount - 1)) / colCount)
        )
      );
      const useCompactRefWidth =
        selectedBox === "Visite et urgence" ||
        selectedBox === "Chirurgie" ||
        selectedBox === "Couronne" ||
        isImplantOnlyContext;
      const colWidth =
        colCount >= 3
          ? multiColWidth
          : useCompactRefWidth
          ? Math.min(standardColWidth, multiColWidth)
          : colCount > 1
          ? multiColWidth
          : Math.min(280, Math.max(180, availRight));
      const top = Math.max(embedded ? 8 : 14, Math.round(cardTopRel) + 8);
      const modalBottom = Math.min(containerHeight - 12, Math.round(cardBottomRel));
      const maxHeight = Math.max(220, containerHeight - top - 16);
      const alignedHeight = Math.min(maxHeight, Math.max(240, modalBottom - top));
      const nextLayout = {
        useSideColumns,
        top,
        rightLeftEdge: Math.min(containerWidth - margin, Math.round(cardRightRel) + gap),
        colWidth,
        maxHeight,
        alignedHeight,
        colCount,
      };
      setActsSideLayout((prev) =>
        prev &&
        prev.useSideColumns === nextLayout.useSideColumns &&
        prev.top === nextLayout.top &&
        prev.rightLeftEdge === nextLayout.rightLeftEdge &&
        prev.colWidth === nextLayout.colWidth &&
        prev.maxHeight === nextLayout.maxHeight &&
        prev.alignedHeight === nextLayout.alignedHeight &&
        prev.colCount === nextLayout.colCount
          ? prev
          : nextLayout
      );
    };

    updateSideLayout();
    const rafId = requestAnimationFrame(updateSideLayout);
    const timerId = window.setTimeout(updateSideLayout, 180);
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => updateSideLayout());
      if (modalCardRef.current) resizeObserver.observe(modalCardRef.current);
      if (embedded && sectionWrapperRef.current) {
        resizeObserver.observe(sectionWrapperRef.current);
      }
    }
    window.addEventListener("resize", updateSideLayout);
    if (!embedded) {
      window.addEventListener("scroll", updateSideLayout, true);
    }

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateSideLayout);
      if (!embedded) {
        window.removeEventListener("scroll", updateSideLayout, true);
      }
    };
  }, [
    isOpen,
    postSaveTreatment,
    rightPanelMode,
    isGeneralAct,
    isToothPreviewEnabled,
    activeSideColumnCount,
    selectedBox,
    isImplantOnlyContext,
    embedded,
    compactHorizontal,
  ]);

  const clearDefinitiveCrownCloseTimer = () => {
    if (definitiveCrownCloseTimerRef.current !== null) {
      window.clearTimeout(definitiveCrownCloseTimerRef.current);
      definitiveCrownCloseTimerRef.current = null;
    }
  };

  const clearOnlayOverlayCloseTimer = () => {
    if (onlayOverlayCloseTimerRef.current !== null) {
      window.clearTimeout(onlayOverlayCloseTimerRef.current);
      onlayOverlayCloseTimerRef.current = null;
    }
  };

  const computeDefinitiveCrownMenuPos = () => {
    const btnEl = definitiveCrownBtnRef.current;
    const rootEl = sideActsRootRef.current;
    if (!btnEl || !rootEl || !actsSideLayout?.useSideColumns) return null;
    const btnRect = btnEl.getBoundingClientRect();
    const rootRect = rootEl.getBoundingClientRect();
    const popRect = definitiveCrownPopoverRef.current?.getBoundingClientRect();
    const width = Math.max(220, Math.min(260, actsSideLayout.colWidth + 16));
    const estimatedH = popRect?.height || 260;
    const desiredLeft = btnRect.left - rootRect.left - width - 10;
    const minLeft = 12 - rootRect.left;
    const left = Math.max(minLeft, desiredLeft);
    const rawTop = btnRect.top - rootRect.top - 4;
    const maxTop = Math.max(0, rootRect.height - estimatedH);
    const top = Math.max(0, Math.min(rawTop, maxTop));
    const btnCenter = btnRect.top - rootRect.top + btnRect.height / 2;
    const arrowTop = Math.max(18, Math.min(estimatedH - 18, btnCenter - top));
    return { top, left, width, arrowTop };
  };

  const computeOnlayOverlayMenuPos = () => {
    const btnEl = onlayOverlayBtnRef.current;
    const rootEl = sideActsRootRef.current;
    if (!btnEl || !rootEl || !actsSideLayout?.useSideColumns) return null;
    const btnRect = btnEl.getBoundingClientRect();
    const rootRect = rootEl.getBoundingClientRect();
    const popRect = onlayOverlayPopoverRef.current?.getBoundingClientRect();
    const width = Math.max(200, Math.min(230, actsSideLayout.colWidth + 6));
    const estimatedH = popRect?.height || 130;
    const desiredLeft = btnRect.left - rootRect.left - width - 10;
    const minLeft = 12 - rootRect.left;
    const left = Math.max(minLeft, desiredLeft);
    const rawTop = btnRect.top - rootRect.top - 4;
    const maxTop = Math.max(0, rootRect.height - estimatedH);
    const top = Math.max(0, Math.min(rawTop, maxTop));
    const btnCenter = btnRect.top - rootRect.top + btnRect.height / 2;
    const arrowTop = Math.max(18, Math.min(estimatedH - 18, btnCenter - top));
    return { top, left, width, arrowTop };
  };

  const openDefinitiveCrownMenuOnHover = () => {
    clearDefinitiveCrownCloseTimer();
    clearOnlayOverlayCloseTimer();
    setIsOnlayOverlayMenuOpen(false);
    const nextPos = computeDefinitiveCrownMenuPos();
    if (nextPos) setDefinitiveCrownMenuPos(nextPos);
    setIsDefinitiveCrownMenuOpen((prev) => {
      if (!prev) {
        definitiveCrownHoverOpenedAtRef.current = Date.now();
      }
      return true;
    });
  };

  const scheduleCloseDefinitiveCrownMenu = () => {
    clearDefinitiveCrownCloseTimer();
    definitiveCrownCloseTimerRef.current = window.setTimeout(() => {
      definitiveCrownCloseTimerRef.current = null;
      if (
        customDefinitiveCrownInputRef.current &&
        document.activeElement === customDefinitiveCrownInputRef.current
      ) {
        return;
      }
      setIsDefinitiveCrownMenuOpen(false);
    }, 200);
  };

  const openOnlayOverlayMenuOnHover = () => {
    clearOnlayOverlayCloseTimer();
    clearDefinitiveCrownCloseTimer();
    setIsDefinitiveCrownMenuOpen(false);
    const nextPos = computeOnlayOverlayMenuPos();
    if (nextPos) setOnlayOverlayMenuPos(nextPos);
    setIsOnlayOverlayMenuOpen((prev) => {
      if (!prev) {
        onlayOverlayHoverOpenedAtRef.current = Date.now();
      }
      return true;
    });
  };

  const scheduleCloseOnlayOverlayMenu = () => {
    clearOnlayOverlayCloseTimer();
    onlayOverlayCloseTimerRef.current = window.setTimeout(() => {
      onlayOverlayCloseTimerRef.current = null;
      setIsOnlayOverlayMenuOpen(false);
    }, 200);
  };

  useEffect(() => {
    return () => {
      clearDefinitiveCrownCloseTimer();
      clearOnlayOverlayCloseTimer();
    };
  }, []);

  useEffect(() => {
    if (
      !isOpen ||
      postSaveTreatment ||
      rightPanelMode !== "acts" ||
      isGeneralAct
    ) {
      clearDefinitiveCrownCloseTimer();
      clearOnlayOverlayCloseTimer();
      setIsDefinitiveCrownMenuOpen(false);
      setIsOnlayOverlayMenuOpen(false);
    }
  }, [isOpen, postSaveTreatment, rightPanelMode, isGeneralAct]);

  useEffect(() => {
    if (!isDefinitiveCrownMenuOpen || !actsSideLayout?.useSideColumns) {
      setDefinitiveCrownMenuPos(null);
      return;
    }

    const updatePos = () => {
      const next = computeDefinitiveCrownMenuPos();
      if (next) setDefinitiveCrownMenuPos(next);
    };

    updatePos();
    const rafId = requestAnimationFrame(updatePos);

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        definitiveCrownPopoverRef.current?.contains(target) ||
        definitiveCrownBtnRef.current?.contains(target)
      ) {
        return;
      }
      setIsDefinitiveCrownMenuOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setIsDefinitiveCrownMenuOpen(false);
      }
    };

    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    document.addEventListener("click", handleClickOutside, true);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
      document.removeEventListener("click", handleClickOutside, true);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isDefinitiveCrownMenuOpen, actsSideLayout?.useSideColumns, actsSideLayout?.colWidth]);

  useEffect(() => {
    if (!isOnlayOverlayMenuOpen || !actsSideLayout?.useSideColumns) {
      setOnlayOverlayMenuPos(null);
      return;
    }

    const updatePos = () => {
      const next = computeOnlayOverlayMenuPos();
      if (next) setOnlayOverlayMenuPos(next);
    };

    updatePos();
    const rafId = requestAnimationFrame(updatePos);

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        onlayOverlayPopoverRef.current?.contains(target) ||
        onlayOverlayBtnRef.current?.contains(target)
      ) {
        return;
      }
      setIsOnlayOverlayMenuOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setIsOnlayOverlayMenuOpen(false);
      }
    };

    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    document.addEventListener("click", handleClickOutside, true);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
      document.removeEventListener("click", handleClickOutside, true);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOnlayOverlayMenuOpen, actsSideLayout?.useSideColumns, actsSideLayout?.colWidth]);

  const allConfiguredQuickActs = useMemo<ClinicalAct[]>(() => {
    return [
      ...(customCategoryActs["Visite et urgence"] || []),
      ...(customCategoryActs["Soin dentaire"] || []),
      ...(customCategoryActs.Chirurgie || []),
      ...(customCategoryActs.Couronne || []),
    ].filter((a) => a.name.trim().length > 0);
  }, [customCategoryActs]);

  const selectedActPrices = useMemo<number[]>(() => {
    const namesToCheck =
      selectedActNames.length > 0
        ? selectedActNames
        : acteRealise.trim()
        ? [acteRealise.trim()]
        : [];
    if (namesToCheck.length === 0) {
      return Array.from(new Set(storedQuickPrices.slice(0, 5)));
    }
    const resolveCanonicalLookupName = (rawName: string): string => {
      if (isCustomMaterialActName(rawName)) {
        return AUTRE_MATERIAU_ACT_NAME.toLowerCase();
      }
      const coiffageCanonical = getCoiffageCanonicalName(rawName);
      if (coiffageCanonical) {
        return coiffageCanonical.toLowerCase();
      }
      return rawName.toLowerCase().trim();
    };
    const collected: number[] = [];
    const singleItemDefaults: number[] = [];
    for (const rawName of namesToCheck) {
      const cleanAct = resolveCanonicalLookupName(rawName);
      const matched =
        actsForSelectedBox.find((a) => a.name.toLowerCase().trim() === cleanAct) ||
        allConfiguredQuickActs.find((a) => a.name.toLowerCase().trim() === cleanAct) ||
        ALL_CLINICAL_ACTS.find((a) => a.name.toLowerCase().trim() === cleanAct);
      if (matched && matched.prices.length > 0) {
        collected.push(...matched.prices);
        if (matched.prices.length === 1) {
          singleItemDefaults.push(matched.prices[0]);
        }
      }
    }
    if (
      namesToCheck.length >= 2 &&
      singleItemDefaults.length === namesToCheck.length
    ) {
      collected.push(singleItemDefaults.reduce((sum, p) => sum + p, 0));
    }
    const rawPrices =
      collected.length > 0 ? collected : storedQuickPrices.slice(0, 5);
    return Array.from(new Set(rawPrices));
  }, [selectedActNames, acteRealise, actsForSelectedBox, allConfiguredQuickActs, storedQuickPrices]);

  const numPrice = Number(price) || 0;
  const numPaid = Number(paid) || 0;
  const numToothTotal = Number(toothTotalPrice) || 0;

  const isVersementTx = Boolean(
    initialTreatment?.isVersement ||
      initialTreatment?.type === "Versement" ||
      initialTreatment?.type === "Versement Global"
  );

  const existingPaidOnTooth = useMemo(() => {
    if (!initialTreatment && forceNewGroup) return 0;
    if (isGeneralAct || selectedTeethList.length === 0) return 0;
    const targetKey = normalizeToothKeys({ toothNumber: selectedTeethList }).join(",");
    if (!targetKey) return 0;
    const matchesTooth = (treatments || []).filter((t) => {
      if (!t) return false;
      if (initialTreatment && String(t.id) === String(initialTreatment.id)) {
        return false;
      }
      const pid = String(t.patientId || (t as any).patient_id || "");
      if (pid && patient?.id && pid !== String(patient.id)) {
        return false;
      }
      return normalizeToothKeys(t).join(",") === targetKey;
    });

    let scopedTreatments: Treatment[];
    if (initialTreatment) {
      scopedTreatments = findActSiblingTreatments({
        sourceTreatment: initialTreatment,
        allTreatments: treatments || [],
        patientId: patient?.id,
      });
    } else if (targetGroupId === "__legacy__") {
      scopedTreatments = matchesTooth.filter(
        (t) => !t.groupId || !String(t.groupId).trim()
      );
    } else if (targetGroupId) {
      scopedTreatments = matchesTooth.filter(
        (t) => String(t.groupId || t.id).trim() === String(targetGroupId).trim()
      );
    } else {
      const firstClinical = matchesTooth.find((t) => !isVersementTreatment(t));
      const defaultGid = firstClinical?.groupId
        ? String(firstClinical.groupId).trim()
        : "";
      scopedTreatments = defaultGid
        ? matchesTooth.filter((t) => String(t.groupId || "").trim() === defaultGid)
        : matchesTooth.filter((t) => !t.groupId || !String(t.groupId).trim());
    }

    return scopedTreatments.reduce(
      (sum, t) =>
        sum +
        (isVersementTreatment(t)
          ? Number(t.paid) || Number(t.price) || 0
          : Number(t.paid) || 0),
      0
    );
  }, [
    treatments,
    patient?.id,
    initialTreatment,
    isGeneralAct,
    selectedTeethList,
    forceNewGroup,
    targetGroupId,
  ]);

  const totalPaidOnTooth = existingPaidOnTooth + numPaid;
  const toothReste = Math.max(0, numToothTotal - totalPaidOnTooth);
  const remainingBalanceForPriceOption = hasManuallyEditedPaid
    ? toothReste
    : Math.max(0, numToothTotal - existingPaidOnTooth);

  const prixAPayerOptions = useMemo<number[]>(() => {
    const basePrices = selectedActPrices.filter((p) => p !== 0);
    if (remainingBalanceForPriceOption <= 0) {
      return [0, ...basePrices];
    }
    return [
      0,
      ...basePrices.filter((p) => p !== remainingBalanceForPriceOption),
      remainingBalanceForPriceOption,
    ];
  }, [selectedActPrices, remainingBalanceForPriceOption]);

  const toothTotalPricesList = useMemo<number[]>(() => {
    const resolveLookup = (rawName: string): string => {
      if (isCustomMaterialActName(rawName)) {
        return AUTRE_MATERIAU_ACT_NAME.toLowerCase();
      }
      const coiffageCanonical = getCoiffageCanonicalName(rawName);
      if (coiffageCanonical) {
        return coiffageCanonical.toLowerCase();
      }
      return rawName.toLowerCase().trim();
    };
    const namesForTotalCheck =
      selectedActNames.length > 0
        ? selectedActNames
        : acteRealise.trim()
        ? [acteRealise.trim()]
        : [];
    const hasMatchedAct = namesForTotalCheck.some((rawName) => {
      const cleanAct = resolveLookup(rawName);
      return (
        Boolean(cleanAct) &&
        (actsForSelectedBox.some(
          (a) => a.name.toLowerCase().trim() === cleanAct && a.prices.length > 0
        ) ||
          allConfiguredQuickActs.some(
            (a) => a.name.toLowerCase().trim() === cleanAct && a.prices.length > 0
          ) ||
          ALL_CLINICAL_ACTS.some(
            (a) => a.name.toLowerCase().trim() === cleanAct && a.prices.length > 0
          ))
      );
    });

    if (!hasMatchedAct) {
      return Array.from(new Set(storedQuickPrices)).sort((a, b) => a - b);
    }
    const maxActPrice = Math.max(0, ...selectedActPrices);
    const higherQuickPrices = storedQuickPrices.filter((p) => p > maxActPrice);
    return Array.from(new Set([...selectedActPrices, ...higherQuickPrices])).sort(
      (a, b) => a - b
    );
  }, [
    acteRealise,
    actsForSelectedBox,
    allConfiguredQuickActs,
    selectedActPrices,
    storedQuickPrices,
  ]);

  const paidPricesList = useMemo<number[]>(() => {
    const remaining =
      numToothTotal > 0 ? Math.max(0, numToothTotal - existingPaidOnTooth) : 0;
    const basePositive = toothTotalPricesList.filter((p) => p > 0);
    if (remaining > 0) {
      const capped = basePositive.filter((p) => p <= remaining);
      return Array.from(new Set([...capped, remaining])).sort((a, b) => a - b);
    }
    return basePositive;
  }, [toothTotalPricesList, numToothTotal, existingPaidOnTooth]);

  const activeSidePriceOptions =
    rightPanelMode === "toothTotalPrices" ? toothTotalPricesList : prixAPayerOptions;

  useEffect(() => {
    if (
      !isOpen ||
      postSaveTreatment ||
      (rightPanelMode !== "prices" && rightPanelMode !== "toothTotalPrices")
    ) {
      setPriceDropdownPos(null);
      return;
    }

    const isToothTotalMode = rightPanelMode === "toothTotalPrices";

    const updatePosition = () => {
      const anchorEl = isToothTotalMode
        ? toothTotalInputBoxRef.current || toothTotalFieldRef.current
        : priceFieldRef.current;
      const priceRect = anchorEl?.getBoundingClientRect();
      if (!priceRect) return;
      const wrapperRect = embedded
        ? sectionWrapperRef.current?.getBoundingClientRect()
        : null;
      if (embedded && !wrapperRect) return;
      const containerLeft = wrapperRect ? wrapperRect.left : 0;
      const containerTop = wrapperRect ? wrapperRect.top : 0;
      const containerWidth = wrapperRect ? wrapperRect.width : window.innerWidth;
      const containerBottom = wrapperRect ? wrapperRect.bottom : window.innerHeight;
      const margin = 12;
      const dropdownWidth = Math.min(
        205,
        Math.max(155, Math.round(priceRect.width))
      );
      const top = Math.round(priceRect.bottom - containerTop + 6);
      const availBelow = Math.floor(containerBottom - priceRect.bottom - 16);
      const useSideColumn = compactHorizontal ? false : availBelow >= 140;
      const left = Math.max(
        margin,
        Math.min(Math.round(priceRect.left - containerLeft), containerWidth - dropdownWidth - margin)
      );
      setPriceDropdownPos({
        useSideColumn,
        top,
        left,
        width: dropdownWidth,
        maxHeight: Math.max(140, Math.min(240, availBelow)),
      });
    };

    updatePosition();
    const rafId = requestAnimationFrame(updatePosition);
    const timerId = window.setTimeout(updatePosition, 180);

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (priceDropdownRef.current?.contains(target)) return;
      if (!embedded && target.closest("[data-price-dropdown]")) return;
      if (isToothTotalMode && toothTotalFieldRef.current?.contains(target)) return;
      if (!isToothTotalMode && priceFieldRef.current?.contains(target)) return;
      setRightPanelMode("none");
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setRightPanelMode("none");
      }
    };

    const cardEl = modalCardRef.current;
    window.addEventListener("resize", updatePosition);
    if (embedded) {
      cardEl?.addEventListener("scroll", updatePosition, true);
    } else {
      window.addEventListener("scroll", updatePosition, true);
    }
    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener("resize", updatePosition);
      if (embedded) {
        cardEl?.removeEventListener("scroll", updatePosition, true);
      } else {
        window.removeEventListener("scroll", updatePosition, true);
      }
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, postSaveTreatment, rightPanelMode, activeSidePriceOptions.length, embedded, compactHorizontal]);

  useEffect(() => {
    if (!isOpen || postSaveTreatment || rightPanelMode !== "paidPrices") return;

    const handleMouseDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (paidDropdownRef.current?.contains(target)) return;
      if (paidFieldRef.current?.contains(target)) return;
      setRightPanelMode("none");
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setRightPanelMode("none");
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen, postSaveTreatment, rightPanelMode]);

  const prochainRdvContext = useMemo(
    () => ({
      isGeneralAct,
      category,
      selectedBox,
      initialTreatmentType: initialTreatment?.type || null,
      activeEsthetiqueSubType,
      isProtheseTotaleContext,
      isProthesePartielleContext,
      isBridgeContext,
      isImplantOnlyContext,
      actsForSelectedBox,
      soinActNames: (customCategoryActs["Soin dentaire"] || [])
        .filter((a) => a.name.trim().length > 0)
        .map((a) => a.name),
    }),
    [
      isGeneralAct,
      category,
      selectedBox,
      initialTreatment?.type,
      activeEsthetiqueSubType,
      isProtheseTotaleContext,
      isProthesePartielleContext,
      isBridgeContext,
      isImplantOnlyContext,
      actsForSelectedBox,
      customCategoryActs,
    ]
  );

  const prochainActeOptions = useMemo<string[]>(() => {
    return resolveProchainRdvActeOptions(prochainRdvContext);
  }, [prochainRdvContext]);

  const prochainRdvPlaceholder = useMemo<string>(() => {
    return resolveProchainRdvPlaceholder(prochainRdvContext);
  }, [prochainRdvContext]);

  const filteredProchainRdvOptions = useMemo<string[]>(() => {
    const normalizeProchain = (val: string) =>
      val
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    const query = isProchainRdvSearching ? normalizeProchain(prochainRdv) : "";
    if (!query) return prochainActeOptions;
    const tokens = query.split(/\s+/).filter(Boolean);
    return prochainActeOptions.filter((opt) => {
      const hay = normalizeProchain(`${opt} ${getClinicalActLabel(opt, l)}`);
      return tokens.every((tok) => hay.includes(tok));
    });
  }, [prochainActeOptions, isProchainRdvSearching, prochainRdv, l]);

  const isUnfinishedSoinTooth = useMemo(() => {
    if (isGeneralAct || selectedTeethList.length === 0) return false;
    const states = getPatientToothStates(patient);
    const targetKey = normalizeToothKeys({ toothNumber: selectedTeethList }).join(",");
    const matchingExisting = (treatments || []).filter((t) => {
      if (!t) return false;
      const pid = String(t.patientId || (t as any).patient_id || "");
      if (pid && patient?.id && pid !== String(patient.id)) return false;
      return normalizeToothKeys(t).join(",") === targetKey;
    });
    const draftIsSoin = isSoinTreatment({
      type: selectedBox || initialTreatment?.type || category,
      acte_realise: acteRealise,
    });
    const toothHasSoin =
      draftIsSoin || matchingExisting.some((t) => isSoinTreatment(t));
    if (!toothHasSoin) return false;
    return selectedTeethList.some((tooth) => states[tooth] !== "termine");
  }, [
    isGeneralAct,
    selectedTeethList,
    patient,
    treatments,
    selectedBox,
    initialTreatment?.type,
    category,
    acteRealise,
  ]);

  if (!isOpen) return null;

  const targetCategory =
    customSectionCategoryOverride || selectedBox || initialTreatment?.type || category || "Soin dentaire";
  const effectiveCategory =
    isGeneralAct
      ? "Autre acte général"
      : isLockedSpecialty
      ? (category as ClinicalCategory)
      : selectedBox ||
        resolveModalActCategory({
          isGeneralAct,
          isProtheseSubContext:
            isProtheseTotaleContext ||
            isProthesePartielleContext ||
            isBridgeContext ||
            isImplantOnlyContext,
          isEsthetiqueSubContext: Boolean(activeEsthetiqueSubType),
          isLockedSpecialty,
          category,
          customSectionCategoryOverride,
          selectedBox,
          initialTreatmentType: initialTreatment?.type,
          selectedFirstActName: selectedActNames[0],
          acteRealise,
          targetCategory,
          allConfiguredQuickActs,
        });

  const selectedActCategory: ClinicalCategory = resolveModalActCategory({
    isGeneralAct,
    isProtheseSubContext:
      isProtheseTotaleContext ||
      isProthesePartielleContext ||
      isBridgeContext ||
      isImplantOnlyContext,
    isEsthetiqueSubContext: Boolean(activeEsthetiqueSubType),
    isLockedSpecialty,
    category,
    customSectionCategoryOverride,
    selectedBox,
    initialTreatmentType: initialTreatment?.type,
    selectedFirstActName: selectedActNames[0],
    acteRealise,
    targetCategory,
    allConfiguredQuickActs,
  });

  const pendingActTextForPreview = (
    selectedActNames.length > 0 ? selectedActNames.join(" + ") : acteRealise
  ).trim();
  const targetTeethForPreview =
    selectedTeethList.length > 0 ? selectedTeethList.slice(0, 4) : ["46"];
  const liveToothPreviewData =
    isGeneralAct || isProtheseTotaleContext
      ? {
          pendingActText: "",
          isFallbackTooth: false,
          items: [] as ReturnType<typeof buildLiveToothPreviewProps>[],
        }
      : {
          pendingActText: pendingActTextForPreview,
          isFallbackTooth: selectedTeethList.length === 0,
          items: targetTeethForPreview.map((tNum) =>
            buildLiveToothPreviewProps({
              toothNum: tNum,
              patientId: patient?.id,
              existingTreatments: treatments,
              toothState: patientToothStates[tNum],
              pendingActeText: pendingActTextForPreview,
              pendingCategory: selectedActCategory,
              editingTreatmentId: initialTreatment?.id,
            })
          ),
        };

  const getCategorySolidColorClass = (cat: ClinicalCategory): string => {
    const quickMeta = FOUR_BOX_META.find((b) => b.id === cat);
    if (quickMeta) return quickMeta.actSelected;
    switch (cat) {
      case "Urgence":
        return "bg-amber-500 border-amber-600 text-white shadow-lg shadow-amber-500/20";
      case "Visite":
      case "Visite et urgence":
        return "bg-sky-600 border-sky-700 text-white shadow-lg shadow-sky-600/20";
      case "Parodontologie":
        return "bg-cyan-600 border-cyan-700 text-white shadow-lg shadow-cyan-600/20";
      case "Prothèse":
        return "bg-blue-600 border-blue-700 text-white shadow-lg shadow-blue-600/20";
      case "Orthodontie":
        return "bg-purple-600 border-purple-700 text-white shadow-lg shadow-purple-600/20";
      case "Esthétique":
        return "bg-amber-500 border-amber-600 text-white shadow-lg shadow-amber-500/20";
      case "Autre acte général":
        return "bg-teal-600 border-teal-700 text-white shadow-lg shadow-teal-600/20";
      default:
        return "bg-emerald-600 border-emerald-700 text-white shadow-lg shadow-emerald-600/20";
    }
  };

  const getCategoryInputBorderClass = (cat: ClinicalCategory | null): string => {
    switch (cat) {
      case "Urgence":
        return "bg-white border-amber-500 ring-2 ring-amber-500/15";
      case "Visite":
      case "Visite et urgence":
        return "bg-white border-sky-500 ring-2 ring-sky-500/15";
      case "Chirurgie":
        return "bg-white border-rose-500 ring-2 ring-rose-500/15";
      case "Couronne":
        return "bg-white border-indigo-600 ring-2 ring-indigo-600/15";
      case "Soin dentaire":
        return "bg-white border-emerald-600 ring-2 ring-emerald-600/15";
      default:
        return "bg-white border-emerald-600 ring-2 ring-emerald-600/15";
    }
  };

  const acteBoxColorClass = acteRealise.trim()
    ? getCategorySolidColorClass(selectedActCategory)
    : "bg-[#f8fbfd] border-[#9bbcd0] ring-2 ring-[#0e7490]/10";

  const activeBoxMeta = FOUR_BOX_META.find((b) => b.id === effectiveCategory);

  const isBoxWithCustomEmptyOptions = (_box: ClinicalCategory | null) => false;

  const handleOpenCategoryBox = (boxId: QuickBoxCategory) => {
    setSelectedBox(boxId);
    setRightPanelMode("acts");
    setIsActSearching(false);
    setActiveCustomSectionKey(null);
    setCustomSectionCategoryOverride(null);
    setErrorMessage("");
    if (!isBoxWithCustomEmptyOptions(boxId) && boxId !== "Soin dentaire") {
      requestAnimationFrame(() => {
        acteInputRef.current?.focus();
      });
    }
  };

  const handleSelectInPlacePrice = (chosenPrice: number) => {
    const freeChosen = chosenPrice === 0;
    setIsFreeSelected(freeChosen);
    setHasManuallyEditedPrice(true);
    setPrice(chosenPrice);
    if (isDoctorCollector && !hasManuallyEditedPaid) {
      setPaid(chosenPrice);
    }
    if (!hasManuallyEditedToothTotal) {
      setToothTotalPrice(chosenPrice);
      setIsToothTotalFreeSelected(freeChosen);
    }
    setRightPanelMode("none");
  };

  const handleSelectToothTotalPrice = (chosenPrice: number) => {
    const freeChosen = chosenPrice === 0;
    setToothTotalPrice(chosenPrice);
    setIsToothTotalFreeSelected(freeChosen);
    setHasManuallyEditedToothTotal(true);
    if (freeChosen && existingPaidOnTooth === 0) {
      setHasManuallyEditedPrice(true);
      setPrice(0);
      setIsFreeSelected(true);
      if (isDoctorCollector && !hasManuallyEditedPaid) {
        setPaid(0);
      }
    }
    setRightPanelMode("none");
  };

  const handleSelectPaidQuickPrice = (chosenPaid: number) => {
    setPaid(chosenPaid);
    setHasManuallyEditedPaid(true);
    setRightPanelMode("none");
  };

  const handleSelectAct = (act: ClinicalAct) => {
    const normActName = (s: string) =>
      (s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    const isPulpotecAct = (s: string) => /\bpulpotec\b/.test(normActName(s));
    const isPansementAct = (s: string) => /^pansement(\s+calmant)?$/.test(normActName(s));
    const isDefinitiveObturationAct = (s: string) => {
      if (isCustomMaterialActName(s)) return true;
      const n = normActName(s);
      return /\bobturation\s+(composite|amalgame)\b/.test(n) || /\bamalgame\b/.test(n);
    };
    const isExtractionAct = (s: string) => /\bextraction\b/.test(normActName(s));
    const pansementActName =
      actsForSelectedBox.find((a) => isPansementAct(a.name))?.name ||
      allConfiguredQuickActs.find((a) => isPansementAct(a.name))?.name ||
      ALL_CLINICAL_ACTS.find((a) => isPansementAct(a.name))?.name ||
      "Pansement";

    const cleanClicked = act.name.toLowerCase().trim();
    const clickedCoiffageKind = getCoiffageKind(act.name);
    const existingIdx = isCustomMaterialActName(act.name)
      ? selectedActNames.findIndex((n) => isCustomMaterialActName(n))
      : clickedCoiffageKind
      ? selectedActNames.findIndex(
          (n) => getCoiffageKind(n) === clickedCoiffageKind
        )
      : selectedActNames.findIndex(
          (n) => n.toLowerCase().trim() === cleanClicked
        );

    let nextNames: string[];
    if (existingIdx >= 0) {
      nextNames = selectedActNames.filter((_, idx) => idx !== existingIdx);
      if (
        isPulpotecAct(act.name) &&
        nextNames.length === 1 &&
        isPansementAct(nextNames[0])
      ) {
        nextNames = [];
      } else if (
        isDefinitiveObturationAct(act.name) &&
        nextNames.some(isPulpotecAct) &&
        !nextNames.some(isPansementAct)
      ) {
        nextNames = [...nextNames, pansementActName];
      }
    } else if (
      isExtractionAct(act.name) ||
      (selectedBox === "Chirurgie" && act.category === "Chirurgie" && !isImplantOnlyContext)
    ) {
      nextNames = [act.name];
    } else if (isCuretagePansementActName(act.name)) {
      const kept = selectedActNames.filter(
        (n) => !isCuretagePansementActName(n)
      );
      nextNames = [...kept, act.name];
    } else if (isPulpotecAct(act.name)) {
      const existingDef = selectedActNames.find(isDefinitiveObturationAct);
      nextNames = existingDef
        ? [act.name, existingDef]
        : [act.name, pansementActName];
    } else if (isDefinitiveObturationAct(act.name)) {
      const kept = selectedActNames.filter(
        (n) => !isPansementAct(n) && !isDefinitiveObturationAct(n)
      );
      nextNames = [...kept, act.name];
    } else if (isSingleToothCrownActName(act.name)) {
      nextNames = applyExclusiveCrownSelection(selectedActNames, act.name);
    } else if (isTenonActName(act.name)) {
      nextNames = applyExclusiveTenonSelection(selectedActNames, act.name);
    } else if (isEndoCanalStageActName(act.name)) {
      nextNames = applyExclusiveEndoCanalStageSelection(selectedActNames, act.name);
    } else if (isCoiffageActName(act.name)) {
      nextNames = applyExclusiveCoiffageSelection(selectedActNames, act.name);
    } else if (isOnlayOrOverlayActName(act.name)) {
      nextNames = applyExclusiveOnlayOverlaySelection(selectedActNames, act.name);
    } else {
      nextNames = [...selectedActNames, act.name];
    }

    if (!nextNames.some((n) => isCustomMaterialActName(n))) {
      setIsCustomMaterialInputOpen(false);
    }
    setOpenCoiffageInput((prev) =>
      prev && !nextNames.some((n) => getCoiffageKind(n) === prev) ? null : prev
    );

    if (!nextNames.some((n) => isCustomDefinitiveCrownActName(n))) {
      setCustomDefinitiveCrownName("");
    }

    const joinedAct = nextNames.join(" + ");
    const isCouronneActName = (name: string) => {
      if (isCustomDefinitiveCrownActName(name)) return true;
      const clean = name.toLowerCase().trim();
      return Boolean(
        (customCategoryActs.Couronne || []).some(
          (a) => a.name.toLowerCase().trim() === clean
        ) ||
          ALL_CLINICAL_ACTS.some(
            (a) => a.category === "Couronne" && a.name.toLowerCase().trim() === clean
          )
      );
    };
    const hasSelectedCouronneAct = nextNames.some(isCouronneActName);
    const isImplantActName = (name: string) => {
      const clean = name.toLowerCase().trim();
      return Boolean(
        IMPLANT_CHIRURGIE_ACT_NAMES.has(clean) ||
          IMPLANT_COURONNE_ACT_NAMES.has(clean) ||
          (protheseSubTypeActsMap.Implant || []).some(
            (a) => a.name.toLowerCase().trim() === clean
          ) ||
          /\bimplant\b/i.test(clean)
      );
    };
    const hasSelectedImplantAct = nextNames.some(isImplantActName);
    setSelectedActNames(nextNames);
    setActiveCustomSectionKey(null);
    setCustomSectionCategoryOverride(
      selectedBox === "Soin dentaire" && hasSelectedCouronneAct
        ? "Couronne"
        : selectedBox === "Couronne" && hasSelectedImplantAct
        ? "Prothèse"
        : null
    );
    setActeRealise(joinedAct);
    setIsActSearching(false);
    setErrorMessage("");
    if (!selectedBox) {
      setSelectedBox(act.category);
    }

    if (nextNames.length === 0) {
      const priceResolution = resolvePriceOnActSelection({
        hasManuallyEditedPrice,
        currentPrice: price,
        nextNamesCount: 0,
        autoResolvedPrice: "",
        isSameAsInitialAct: false,
      });
      if (priceResolution.shouldUpdatePrice) {
        setIsFreeSelected(false);
        setPrice(priceResolution.nextPrice);
        if (isDoctorCollector && !hasManuallyEditedPaid) {
          setPaid(priceResolution.nextPrice);
        }
        if (!hasManuallyEditedToothTotal) {
          setToothTotalPrice(priceResolution.nextPrice);
          setIsToothTotalFreeSelected(false);
        }
      }
      return;
    }

    if (nextNames.length === 1) {
      const lookupSingle = isCustomMaterialActName(nextNames[0])
        ? AUTRE_MATERIAU_ACT_NAME.toLowerCase()
        : getCoiffageCanonicalName(nextNames[0])?.toLowerCase() ||
          nextNames[0].toLowerCase().trim();
      const singleActObj =
        actsForSelectedBox.find(
          (a) => a.name.toLowerCase().trim() === lookupSingle
        ) ||
        allConfiguredQuickActs.find(
          (a) => a.name.toLowerCase().trim() === lookupSingle
        ) ||
        act;
      const uniquePrices = Array.from(
        new Set(
          (singleActObj.prices || []).filter(
            (n) => typeof n === "number" && !isNaN(n) && n >= 0
          )
        )
      );

      const isSameAsInitialAct =
        !!initialTreatment &&
        nextNames[0].toLowerCase().trim() ===
          (initialTreatment.acte_realise || initialTreatment.type || "")
            .toLowerCase()
            .trim();

      const autoSinglePrice: number | "" =
        uniquePrices.length === 1 ? uniquePrices[0] : "";
      const priceResolution = resolvePriceOnActSelection({
        hasManuallyEditedPrice,
        currentPrice: price,
        nextNamesCount: 1,
        autoResolvedPrice: autoSinglePrice,
        isSameAsInitialAct,
      });

      if (priceResolution.shouldUpdatePrice) {
        setIsFreeSelected(false);
        setPrice(priceResolution.nextPrice);
        if (isDoctorCollector && !hasManuallyEditedPaid) {
          setPaid(priceResolution.nextPrice);
        }
        if (!hasManuallyEditedToothTotal) {
          setToothTotalPrice(priceResolution.nextPrice);
          setIsToothTotalFreeSelected(false);
        }
      }
    } else {
      const resolveSinglePrice = (name: string): number | null => {
        const clean = isCustomMaterialActName(name)
          ? AUTRE_MATERIAU_ACT_NAME.toLowerCase()
          : getCoiffageCanonicalName(name)?.toLowerCase() ||
            name.toLowerCase().trim();
        const found =
          actsForSelectedBox.find((a) => a.name.toLowerCase().trim() === clean) ||
          allConfiguredQuickActs.find((a) => a.name.toLowerCase().trim() === clean) ||
          ALL_CLINICAL_ACTS.find((a) => a.name.toLowerCase().trim() === clean);
        const uniq = Array.from(
          new Set(
            (found?.prices || []).filter(
              (n) => typeof n === "number" && !isNaN(n) && n >= 0
            )
          )
        );
        return uniq.length === 1 ? uniq[0] : null;
      };
      const resolvedPrices = nextNames.map(resolveSinglePrice);
      const combinedPrice: number | "" = resolvedPrices.every(
        (p): p is number => p !== null
      )
        ? resolvedPrices.reduce((sum, p) => sum + p, 0)
        : "";
      const priceResolution = resolvePriceOnActSelection({
        hasManuallyEditedPrice,
        currentPrice: price,
        nextNamesCount: nextNames.length,
        autoResolvedPrice: combinedPrice,
        isSameAsInitialAct: false,
      });
      if (priceResolution.shouldUpdatePrice) {
        setIsFreeSelected(false);
        setPrice(priceResolution.nextPrice);
        if (isDoctorCollector && !hasManuallyEditedPaid) {
          setPaid(priceResolution.nextPrice);
        }
        if (!hasManuallyEditedToothTotal) {
          setToothTotalPrice(priceResolution.nextPrice);
          setIsToothTotalFreeSelected(false);
        }
      }
      if (
        !actsSideLayout?.useSideColumns &&
        !isCustomMaterialActName(act.name) &&
        !isCoiffageActName(act.name)
      ) {
        setRightPanelMode("none");
      }
    }
  };

  const handleClickAutreMateriauAct = (act: ClinicalAct) => {
    setOpenCoiffageInput(null);
    const isAlreadySelected = selectedActNames.some((n) =>
      isCustomMaterialActName(n)
    );
    if (!isAlreadySelected) {
      const formatted = formatCustomMaterialActName(customMaterialName);
      handleSelectAct({ ...act, name: formatted });
      setIsCustomMaterialInputOpen(true);
      requestAnimationFrame(() => {
        customMaterialInputRef.current?.focus();
      });
      return;
    }
    if (!isCustomMaterialInputOpen) {
      setIsCustomMaterialInputOpen(true);
      requestAnimationFrame(() => {
        customMaterialInputRef.current?.focus();
      });
      return;
    }
    handleSelectAct(act);
    setIsCustomMaterialInputOpen(false);
  };

  const handleCustomMaterialInputChange = (
    nextMaterial: string,
    templateAct: ClinicalAct
  ) => {
    setCustomMaterialName(nextMaterial);
    const formatted = formatCustomMaterialActName(nextMaterial);
    const normStr = (s: string) =>
      (s || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    const isOtherDefObturation = (s: string) => {
      if (isCustomMaterialActName(s)) return true;
      const n = normStr(s);
      return (
        /\bobturation\s+(composite|amalgame)\b/.test(n) ||
        /\bamalgame\b/.test(n) ||
        /^pansement(\s+calmant)?$/.test(n)
      );
    };
    const hasCustomIdx = selectedActNames.findIndex((n) =>
      isCustomMaterialActName(n)
    );
    const nextNames =
      hasCustomIdx >= 0
        ? selectedActNames.map((n, i) => (i === hasCustomIdx ? formatted : n))
        : [
            ...selectedActNames.filter((n) => !isOtherDefObturation(n)),
            formatted,
          ];
    setSelectedActNames(nextNames);
    setActeRealise(nextNames.join(" + "));
    setIsActSearching(false);
    setErrorMessage("");
    if (!selectedBox) {
      setSelectedBox(templateAct.category);
    }
  };

  const handleCustomDefinitiveCrownInputChange = (nextCrownType: string) => {
    setCustomDefinitiveCrownName(nextCrownType);
    const formatted = formatCustomDefinitiveCrownActName(nextCrownType);
    const nextNames = formatted
      ? applyExclusiveCrownSelection(selectedActNames, formatted)
      : selectedActNames.filter((n) => !isCustomDefinitiveCrownActName(n));
    setSelectedActNames(nextNames);
    setActeRealise(nextNames.join(" + "));
    setIsActSearching(false);
    setErrorMessage("");
    if (formatted) {
      setCustomSectionCategoryOverride(
        selectedBox === "Soin dentaire" ? "Couronne" : null
      );
      if (!selectedBox) {
        setSelectedBox("Couronne");
      }
    }
  };

  const handleClickCoiffageAct = (act: ClinicalAct, kind: CoiffageKind) => {
    setIsCustomMaterialInputOpen(false);
    const isAlreadySelected = selectedActNames.some(
      (n) => getCoiffageKind(n) === kind
    );
    if (!isAlreadySelected) {
      const formatted = formatCoiffageActName(kind, coiffageMaterials[kind]);
      handleSelectAct({ ...act, name: formatted });
      setOpenCoiffageInput(kind);
      requestAnimationFrame(() => {
        coiffageInputRef.current?.focus();
      });
      return;
    }
    if (openCoiffageInput !== kind) {
      setOpenCoiffageInput(kind);
      requestAnimationFrame(() => {
        coiffageInputRef.current?.focus();
      });
      return;
    }
    handleSelectAct(act);
    setOpenCoiffageInput(null);
  };

  const handleCoiffageInputChange = (
    kind: CoiffageKind,
    nextMaterial: string,
    templateAct: ClinicalAct
  ) => {
    setCoiffageMaterials((prev) => ({ ...prev, [kind]: nextMaterial }));
    const formatted = formatCoiffageActName(kind, nextMaterial);
    const filtered = selectedActNames.filter(
      (n) => !isCoiffageActName(n) || getCoiffageKind(n) === kind
    );
    const existingIdx = filtered.findIndex(
      (n) => getCoiffageKind(n) === kind
    );
    const nextNames =
      existingIdx >= 0
        ? filtered.map((n, i) => (i === existingIdx ? formatted : n))
        : [...filtered, formatted];
    setSelectedActNames(nextNames);
    setActeRealise(nextNames.join(" + "));
    setIsActSearching(false);
    setErrorMessage("");
    if (!selectedBox) {
      setSelectedBox(templateAct.category);
    }
  };

  const parsePriceInputs = (inputs: string[]): number[] => {
    const tokens = inputs
      .map((part) => part.replace(/\D/g, ""))
      .filter(Boolean)
      .map((digits) => parseInt(digits, 10))
      .filter((n) => !isNaN(n) && n >= 0);
    const unique = Array.from(new Set(tokens));
    return unique.length > 0 ? unique : storedQuickPrices.slice(0, 5);
  };

  const handleOpenActsSettings = (preferredTab?: SettingsTabKey) => {
    const nextDraft: Record<
      QuickBoxCategory,
      {
        name: string;
        priceInputs: string[];
        soinGroup?: SoinSubGroup;
        visiteUrgenceGroup?: VisiteUrgenceSubGroup;
        baseActName?: string;
      }[]
    > = {
      "Visite et urgence": [],
      "Soin dentaire": [],
      Chirurgie: [],
      Couronne: [],
    };
    for (const cat of QUICK_BOX_CATEGORIES) {
      nextDraft[cat] = (customCategoryActs[cat] || []).map((a) => {
        const iconLockKey = resolveActIconAndLockKey(a);
        const baseActName =
          (a.baseActName || "").trim() ||
          (iconLockKey &&
          (hasActOdontogramShapeIcon(iconLockKey) || isProtectedQuickActName(iconLockKey))
            ? iconLockKey
            : undefined);
        return {
          name: a.name,
          priceInputs: a.prices.length > 0 ? a.prices.map((p) => String(p)) : [""],
          ...(baseActName ? { baseActName } : {}),
          ...(cat === "Soin dentaire" ? { soinGroup: resolveSoinGroup(a) } : {}),
          ...(cat === "Visite et urgence"
            ? { visiteUrgenceGroup: resolveVisiteUrgenceGroup(a) }
            : {}),
        };
      });
    }
    setSettingsDraft(nextDraft);
    setMotifsDraft(
      isGeneralAct
        ? {
            symptomes: [...customMotifs.generalSymptomes],
            demandes: [...customMotifs.generalDemandes],
          }
        : {
            symptomes: [...customMotifs.symptomes],
            demandes: [...customMotifs.demandes],
          }
    );
    const normalizedBox =
      selectedBox === "Urgence" || selectedBox === "Visite"
        ? "Visite et urgence"
        : selectedBox;
    const initialTab: SettingsTabKey =
      preferredTab
        ? preferredTab
        : normalizedBox && QUICK_BOX_CATEGORIES.includes(normalizedBox as QuickBoxCategory)
        ? (normalizedBox as QuickBoxCategory)
        : "Visite et urgence";
    setSettingsTab(initialTab);
    setNewMotifInputs({ symptomes: "", demandes: "" });
    setIsActsSettingsOpen(true);
  };

  const flushPendingActsServerSave = () => {
    if (actsSaveDebounceRef.current) {
      clearTimeout(actsSaveDebounceRef.current);
      actsSaveDebounceRef.current = null;
    }
    if (pendingServerActsSettingsRef.current) {
      const toFlush = pendingServerActsSettingsRef.current;
      pendingServerActsSettingsRef.current = null;
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toFlush),
      }).catch(() => {});
    }
  };

  const handleCloseActsSettings = () => {
    flushPendingActsServerSave();
    setPendingActsSettingsConfirm(null);
    setIsActsSettingsOpen(false);
  };

  const persistActsSettings = (
    nextDraft: typeof settingsDraft,
    nextMotifsDraft: typeof motifsDraft,
    immediateServer = false
  ) => {
    const nextMap: Record<QuickBoxCategory, ClinicalAct[]> = {
      "Visite et urgence": [],
      "Soin dentaire": [],
      Chirurgie: [],
      Couronne: [],
    };
    for (const cat of QUICK_BOX_CATEGORIES) {
      nextMap[cat] = (nextDraft[cat] || [])
        .map((row) => {
          const parsedPrices = parsePriceInputs(row.priceInputs);
          const firstPos = parsedPrices.find((p) => p > 0);
          const iconLockKey = resolveActIconAndLockKey(row);
          const preservedBase =
            (row.baseActName || "").trim() ||
            (iconLockKey &&
            (hasActOdontogramShapeIcon(iconLockKey) || isProtectedQuickActName(iconLockKey))
              ? iconLockKey
              : undefined);
          return {
            name: row.name.trim(),
            category: cat,
            prices: parsedPrices,
            defaultPrice: firstPos ?? parsedPrices[0] ?? 0,
            ...(preservedBase ? { baseActName: preservedBase } : {}),
            ...(cat === "Soin dentaire"
              ? { soinGroup: resolveSoinGroup({ name: row.name, soinGroup: row.soinGroup }) }
              : {}),
            ...(cat === "Visite et urgence"
              ? {
                  visiteUrgenceGroup: resolveVisiteUrgenceGroup({
                    name: row.name,
                    visiteUrgenceGroup: row.visiteUrgenceGroup,
                  }),
                }
              : {}),
          };
        });
    }

    const cleanedSymptomes = normalizeMotifList(nextMotifsDraft.symptomes, []);
    const cleanedDemandes = normalizeMotifList(nextMotifsDraft.demandes, []);
    const nextMotifs: CustomMotifsConfig = isGeneralAct
      ? {
          ...customMotifsRef.current,
          generalSymptomes: cleanedSymptomes,
          generalDemandes: cleanedDemandes,
        }
      : {
          ...customMotifsRef.current,
          symptomes: cleanedSymptomes,
          demandes: cleanedDemandes,
        };

    isSelfPersistingActsRef.current = true;
    try {
      setCustomCategoryActs(nextMap);
      try {
        localStorage.setItem(CUSTOM_QUICK_ACTS_STORAGE_KEY, JSON.stringify(nextMap));
      } catch (_) {}

      setCustomMotifs(nextMotifs);
      customMotifsRef.current = nextMotifs;
      try {
        localStorage.setItem(CUSTOM_QUICK_MOTIFS_STORAGE_KEY, JSON.stringify(nextMotifs));
      } catch (_) {}

      try {
        window.dispatchEvent(new Event(QUICK_ACTS_UPDATED_EVENT));
      } catch (_) {}
    } finally {
      isSelfPersistingActsRef.current = false;
    }

    const currentSettings = latestReceptionSettingsRef.current;
    const nextSettings: typeof currentSettings = {
      ...currentSettings,
      interfaceConfig: {
        ...currentSettings.interfaceConfig,
        waitingRoom: {
          ...currentSettings.interfaceConfig?.waitingRoom,
          quickCategoryActs: nextMap,
          quickMotifs: nextMotifs,
        },
      },
    };
    latestReceptionSettingsRef.current = nextSettings;
    setReceptionSettings(nextSettings);

    if (actsSaveDebounceRef.current) {
      clearTimeout(actsSaveDebounceRef.current);
      actsSaveDebounceRef.current = null;
    }
    if (immediateServer) {
      pendingServerActsSettingsRef.current = null;
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSettings),
      }).catch(() => {});
    } else {
      pendingServerActsSettingsRef.current = nextSettings;
      actsSaveDebounceRef.current = setTimeout(() => {
        actsSaveDebounceRef.current = null;
        if (pendingServerActsSettingsRef.current) {
          const toSend = pendingServerActsSettingsRef.current;
          pendingServerActsSettingsRef.current = null;
          fetch("/api/settings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(toSend),
          }).catch(() => {});
        }
      }, 300);
    }
  };

  const handleAddDraftMotif = (group: MotifSubGroup) => {
    const clean = (newMotifInputs[group] || "").trim();
    if (!clean) return;
    const nextMotifsDraft = {
      ...motifsDraft,
      [group]: [...motifsDraft[group], clean],
    };
    setMotifsDraft(nextMotifsDraft);
    setNewMotifInputs((prev) => ({
      ...prev,
      [group]: "",
    }));
    persistActsSettings(settingsDraft, nextMotifsDraft, true);
  };

  const executeResetCategoryActs = (tab: SettingsTabKey) => {
    if (tab === "Motif") {
      const nextMotifsDraft = isGeneralAct
        ? {
            symptomes: [...DEFAULT_GENERAL_MOTIFS.symptomes],
            demandes: [...DEFAULT_GENERAL_MOTIFS.demandes],
          }
        : {
            symptomes: [...DEFAULT_STANDARD_MOTIFS.symptomes],
            demandes: [...DEFAULT_STANDARD_MOTIFS.demandes],
          };
      setMotifsDraft(nextMotifsDraft);
      persistActsSettings(settingsDraft, nextMotifsDraft, true);
      return;
    }
    const defaults = buildDefaultQuickActsForCategory(
      tab,
      storedSubOptionsMap,
      storedQuickPrices
    );
    const nextDraft = {
      ...settingsDraft,
      [tab]: defaults.map((a) => ({
        name: a.name,
        priceInputs: a.prices.length > 0 ? a.prices.map((p) => String(p)) : [""],
        ...(tab === "Soin dentaire" ? { soinGroup: resolveSoinGroup(a) } : {}),
        ...(tab === "Visite et urgence"
          ? { visiteUrgenceGroup: resolveVisiteUrgenceGroup(a) }
          : {}),
      })),
    };
    setSettingsDraft(nextDraft);
    persistActsSettings(nextDraft, motifsDraft, true);
  };

  const isExtractionSelection =
    !isImplantOnlyContext &&
    !isGeneralAct &&
    (selectedBox === "Chirurgie" ||
      /\bextraction\b/i.test(acteRealise) ||
      selectedActNames.some((n) => /\bextraction\b/i.test(n)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (promptPerformingDoctor && !selectedPerformingDoctor) {
      const msg = "Veuillez sélectionner le médecin ayant réalisé cet acte.";
      setDoctorSelectionError(msg);
      setErrorMessage(msg);
      return;
    }

    if (!acteRealise.trim()) {
      setErrorMessage(
        l === "ar"
          ? "يرجى اختيار أو إدخال الإجراء الطبي المنجز."
          : l === "en"
          ? "Please select or enter a procedure."
          : "Veuillez sélectionner ou saisir un acte réalisé."
      );
      return;
    }

    setDoctorSelectionError("");
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const cleanTeeth = toothNumber
        ? toothNumber
            .split(/[\s,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const finalCategory: ClinicalCategory = resolveModalActCategory({
        isGeneralAct,
        isProtheseSubContext:
          isProtheseTotaleContext ||
          isProthesePartielleContext ||
          isBridgeContext ||
          isImplantOnlyContext,
        isEsthetiqueSubContext: Boolean(activeEsthetiqueSubType),
        isLockedSpecialty,
        category,
        customSectionCategoryOverride,
        selectedBox,
        initialTreatmentType: initialTreatment?.type,
        selectedFirstActName: selectedActNames[0],
        acteRealise,
        targetCategory,
        allConfiguredQuickActs,
      });

      const targetToothKey = normalizeToothKeys({ toothNumber: cleanTeeth }).join(",");
      const allForExactTooth =
        !isGeneralAct && targetToothKey
          ? (treatments || []).filter((t) => {
              if (!t) return false;
              if (initialTreatment && String(t.id) === String(initialTreatment.id)) {
                return false;
              }
              const pid = String(t.patientId || (t as any).patient_id || "");
              if (pid && patient?.id && pid !== String(patient.id)) {
                return false;
              }
              return normalizeToothKeys(t).join(",") === targetToothKey;
            })
          : [];

      const existingForExactTooth = (() => {
        if (!initialTreatment && forceNewGroup) return [];
        if (initialTreatment) {
          return findActSiblingTreatments({
            sourceTreatment: initialTreatment,
            allTreatments: treatments || [],
            patientId: patient?.id,
          });
        }
        if (targetGroupId === "__legacy__") {
          return allForExactTooth.filter((t) => !t.groupId || !String(t.groupId).trim());
        }
        if (targetGroupId) {
          return allForExactTooth.filter(
            (t) => String(t.groupId || t.id).trim() === String(targetGroupId).trim()
          );
        }
        // Sans targetGroupId explicite : ne pas fusionner des groupes déjà distincts
        const firstClinical = allForExactTooth.find((t) => !isVersementTreatment(t));
        const defaultGid = firstClinical?.groupId ? String(firstClinical.groupId).trim() : "";
        if (!defaultGid) {
          return allForExactTooth.filter((t) => !t.groupId || !String(t.groupId).trim());
        }
        return allForExactTooth.filter(
          (t) => String(t.groupId || "").trim() === defaultGid
        );
      })();

      const existingClinicalForExactTooth = existingForExactTooth.filter(
        (t) => !isVersementTreatment(t)
      );

      const fallbackGroupId =
        initialTreatment?.groupId ||
        Date.now().toString(36) + Math.random().toString(36).substring(2);
      const sharedGroupId =
        !initialTreatment && forceNewGroup
          ? fallbackGroupId
          : !initialTreatment && targetGroupId && targetGroupId !== "__legacy__"
          ? targetGroupId
          : initialTreatment
          ? resolveActSharedGroupId(initialTreatment, existingForExactTooth, fallbackGroupId)
          : !isGeneralAct && targetToothKey && existingForExactTooth.length > 0
          ? existingClinicalForExactTooth[0]?.groupId ||
            existingClinicalForExactTooth[0]?.id ||
            existingForExactTooth[0]?.groupId ||
            fallbackGroupId
          : fallbackGroupId;

      const trimmedMotif = motifConsultation.trim();
      const nowIso = new Date().toISOString();
      const syncSiblingToothTreatments = async () => {
        if ((!initialTreatment && forceNewGroup) || isGeneralAct || !targetToothKey || !onUpdateTreatment) return;
        for (const sib of existingForExactTooth) {
          const isSibVersement = isVersementTreatment(sib);
          const needsGroupSync = sib.groupId !== sharedGroupId;
          const needsToothSync =
            Boolean(initialTreatment) &&
            normalizeToothKeys(sib).join(",") !== targetToothKey;
          const needsBudgetSync =
            !isSibVersement &&
            Number(sib.globalEstimatedPrice || 0) !== numToothTotal;
          const needsMotifSync =
            !isSibVersement &&
            ((sib.motifConsultation || "").trim() !== trimmedMotif ||
              (sib.motif || "").trim() !== trimmedMotif);
          if (needsGroupSync || needsToothSync || needsBudgetSync || needsMotifSync) {
            await onUpdateTreatment({
              ...sib,
              groupId: sharedGroupId,
              ...(needsToothSync
                ? {
                    toothNumber: cleanTeeth,
                    ...((sib as any).tooth_number !== undefined
                      ? { tooth_number: cleanTeeth }
                      : {}),
                  }
                : {}),
              ...(isSibVersement
                ? {}
                : {
                    globalEstimatedPrice: numToothTotal,
                    motifConsultation: trimmedMotif,
                    motif: trimmedMotif,
                  }),
              ...(needsToothSync ? { updatedAt: nowIso } : {}),
            });
          }
        }
      };

      const computedIsFree = !isVersementTx && numPrice === 0 && isFreeSelected;
      const archTag = cleanTeeth.join(" ").trim();
      const protheseTotaleDescription = isProtheseTotaleContext
        ? archTag
          ? `Prothèse totale ${archTag.toLowerCase()}`
          : "Prothèse totale"
        : undefined;
      const prothesePartielleDescription = isProthesePartielleContext
        ? archTag
          ? `Prothèse partielle ${archTag.toLowerCase()}`
          : "Prothèse partielle"
        : undefined;
      const bridgeDescription =
        isBridgeContext && !/bridge|جسر/i.test(acteRealise.trim())
          ? "Bridge"
          : undefined;
      const implantDescription =
        isImplantToothPickerEnabled && !/implant|زرع/i.test(acteRealise.trim())
          ? "Implant"
          : undefined;
      const specialtySubTypeDescription =
        protheseTotaleDescription ||
        prothesePartielleDescription ||
        bridgeDescription ||
        activeEsthetiqueSubType ||
        implantDescription ||
        undefined;

      let completedTreatment: Treatment | null = null;
      if (initialTreatment) {
        if (onUpdateTreatment) {
          const updated: Treatment = {
            ...initialTreatment,
            type: isVersementTx ? initialTreatment.type : finalCategory,
            isVersement: isVersementTx ? true : initialTreatment.isVersement,
            toothNumber: cleanTeeth,
            ...((initialTreatment as any).tooth_number !== undefined
              ? { tooth_number: cleanTeeth }
              : {}),
            acte_realise: acteRealise.trim(),
            ...(specialtySubTypeDescription && !initialTreatment.description
              ? { description: specialtySubTypeDescription }
              : {}),
            price: numPrice,
            paid: numPaid,
            isFree: computedIsFree,
            observation: observation.trim(),
            motifConsultation: motifConsultation.trim(),
            motif: motifConsultation.trim(),
            ...(isExtractionSelection
              ? { isFinished: true }
              : actCompletionStatus
              ? { isFinished: actCompletionStatus === "termine" }
              : {}),
            prochainRdv: prochainRdv.trim(),
            date: date ? new Date(date).toISOString() : initialTreatment.date,
            groupId: sharedGroupId,
            globalEstimatedPrice: isVersementTx
              ? (initialTreatment.globalEstimatedPrice ?? 0)
              : numToothTotal,
            ...(promptPerformingDoctor && selectedPerformingDoctor
              ? {
                  doctor: selectedPerformingDoctor.doctor,
                  doctorId: selectedPerformingDoctor.doctorId,
                }
              : {}),
          };
          await syncSiblingToothTreatments();
          await onUpdateTreatment(updated);
          let clearOldToothTermine: string | undefined;
          if (!isGeneralAct && cleanTeeth.length === 1) {
            const prevToothKeys = normalizeToothKeys(initialTreatment);
            if (prevToothKeys.length === 1 && prevToothKeys[0] !== cleanTeeth[0]) {
              const oldTooth = prevToothKeys[0];
              const newTooth = cleanTeeth[0];
              const movedIds = new Set<string>([
                String(initialTreatment.id || ""),
                ...existingForExactTooth.map((s) => String(s.id || "")),
              ]);
              const oldToothStillHasTx = (treatments || []).some((cand) => {
                if (!cand || movedIds.has(String(cand.id || ""))) return false;
                const pid = String(cand.patientId || (cand as any).patient_id || "");
                if (pid && patient?.id && pid !== String(patient.id)) return false;
                return normalizeToothKeys(cand).includes(oldTooth);
              });
              if (!oldToothStillHasTx) {
                clearOldToothTermine = oldTooth;
              }
              if (!actCompletionStatus) {
                const latestPatient = patientRef.current || patient;
                let baseStates: Record<string, any> = {};
                if (
                  latestPatient?.toothStates &&
                  typeof latestPatient.toothStates === "object" &&
                  !Array.isArray(latestPatient.toothStates)
                ) {
                  baseStates = { ...latestPatient.toothStates };
                }
                const { nextStates, changed } = computeToothStatesAfterMove(
                  baseStates,
                  oldTooth,
                  newTooth,
                  oldToothStillHasTx
                );
                if (changed) {
                  let confirmedStates = nextStates;
                  if (latestPatient?.id) {
                    try {
                      const res = await fetch(`/api/patients/${latestPatient.id}/tooth-states`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ toothStates: nextStates }),
                      });
                      if (res.ok) {
                        const data = await res.json().catch(() => null);
                        if (data?.toothStates && typeof data.toothStates === "object") {
                          confirmedStates = data.toothStates;
                        }
                      }
                    } catch (err) {
                      console.error("Failed to sync tooth states after moving act:", err);
                    }
                  }
                  onUpdatePatient?.({ ...latestPatient, toothStates: confirmedStates });
                }
              }
            }
          }
          if (!isExtractionSelection && actCompletionStatus && cleanTeeth.length > 0) {
            await syncToothStatesForCompletion(
              cleanTeeth,
              actCompletionStatus,
              clearOldToothTermine ? [clearOldToothTermine] : undefined
            );
          }
          completedTreatment = updated;
          if (!isExtractionSelection && !isVersementTx) {
            setPostSaveTreatment(updated);
            setPostSaveStatus(initialTreatment.isFinished ? "termine" : "pas_encore");
            return;
          }
        }
      } else {
        const newId = `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
        const performingDoc =
          promptPerformingDoctor && selectedPerformingDoctor
            ? selectedPerformingDoctor
            : resolvePerformingDoctor(
                currentDoctor,
                currentUser,
                loginRole,
                registeredDoctors
              );
        const newTreatment: Treatment = {
          id: newId,
          patientId: String(patient.id),
          toothNumber: cleanTeeth,
          type: finalCategory,
          price: numPrice,
          paid: numPaid,
          isFree: computedIsFree,
          date: date ? new Date(date).toISOString() : new Date().toISOString(),
          acte_realise: acteRealise.trim(),
          ...(specialtySubTypeDescription ? { description: specialtySubTypeDescription } : {}),
          observation: observation.trim(),
          prochainRdv: prochainRdv.trim(),
          motif: motifConsultation.trim(),
          motifConsultation: motifConsultation.trim(),
          isFinished: isExtractionSelection ? true : actCompletionStatus === "termine",
          groupId: sharedGroupId,
          globalEstimatedPrice: numToothTotal,
          doctor: performingDoc?.doctor,
          doctorId: performingDoc?.doctorId,
        };

        await syncSiblingToothTreatments();

        if (onAddTreatment) {
          await onAddTreatment(newTreatment);
        }

        if (!isExtractionSelection && actCompletionStatus && cleanTeeth.length > 0) {
          await syncToothStatesForCompletion(cleanTeeth, actCompletionStatus);
        }

        completedTreatment = newTreatment;
        if (!isExtractionSelection && !isVersementTx) {
          setPostSaveTreatment(newTreatment);
          setPostSaveStatus(null);
          return;
        }
      }
      if (onSavedComplete && completedTreatment) {
        onSavedComplete(completedTreatment);
      } else {
        onClose();
      }
    } catch (err) {
      console.error("Erreur lors de l'enregistrement de l'acte:", err);
      setErrorMessage(
        l === "ar"
          ? "حدث خطأ أثناء الحفظ."
          : l === "en"
          ? "An error occurred while saving."
          : "Une erreur est survenue lors de l'enregistrement."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseAfterPostSave = (completedOverride?: Treatment | null) => {
    const completed = completedOverride ?? postSaveTreatment;
    setPostSaveTreatment(null);
    setPostSaveStatus(null);
    if (onSavedComplete && completed) {
      onSavedComplete(completed);
    } else {
      onClose();
    }
  };

  const syncToothStatesForCompletion = async (
    teeth: string[],
    status: "termine" | "pas_encore",
    clearStaleTermineTeeth?: string[]
  ) => {
    if (teeth.length === 0) return;
    let baseStates: Record<string, any> = {};
    const latestPatient = patientRef.current || patient;
    if (
      latestPatient?.toothStates &&
      typeof latestPatient.toothStates === "object" &&
      !Array.isArray(latestPatient.toothStates)
    ) {
      baseStates = { ...latestPatient.toothStates };
    } else if (typeof (latestPatient as any)?.tooth_states === "string") {
      try {
        const parsed = JSON.parse((latestPatient as any).tooth_states);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          baseStates = { ...parsed };
        }
      } catch (_) {}
    }

    if (clearStaleTermineTeeth && clearStaleTermineTeeth.length > 0) {
      clearStaleTermineTeeth.forEach((oldTooth) => {
        if (!teeth.includes(oldTooth) && baseStates[oldTooth] === "termine") {
          delete baseStates[oldTooth];
        }
      });
    }

    if (status === "termine") {
      teeth.forEach((tooth) => {
        baseStates[tooth] = "termine";
      });
    } else {
      teeth.forEach((tooth) => {
        if (baseStates[tooth] === "termine") {
          delete baseStates[tooth];
        }
      });
    }

    let confirmedStates = baseStates;
    if (latestPatient?.id) {
      try {
        const res = await fetch(`/api/patients/${latestPatient.id}/tooth-states`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toothStates: baseStates }),
        });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.toothStates && typeof data.toothStates === "object") {
            confirmedStates = data.toothStates;
          }
        }
      } catch (err) {
        console.error("Failed to save tooth states after soin dentaire:", err);
      }
    }
    onUpdatePatient?.({ ...latestPatient, toothStates: confirmedStates });
  };

  const handleConfirmPostSave = async (statusOverride?: "termine" | "pas_encore") => {
    if (!postSaveTreatment || isSavingPostSave) return;
    const effectiveStatus = statusOverride ?? postSaveStatus;
    if (statusOverride) {
      setPostSaveStatus(statusOverride);
    }
    setIsSavingPostSave(true);
    try {
      const shouldMarkFinished = effectiveStatus === "termine";

      const teeth = postSaveTreatment.toothNumber || [];
      if (teeth.length > 0 && (effectiveStatus === "termine" || effectiveStatus === "pas_encore")) {
        await syncToothStatesForCompletion(teeth, effectiveStatus);
      }

      let finalSavedTreatment = postSaveTreatment;
      if (
        onUpdateTreatment &&
        shouldMarkFinished !== Boolean(postSaveTreatment.isFinished)
      ) {
        finalSavedTreatment = {
          ...postSaveTreatment,
          isFinished: shouldMarkFinished,
          updatedAt: new Date().toISOString(),
        };
        await onUpdateTreatment(finalSavedTreatment);
      }

      handleCloseAfterPostSave(finalSavedTreatment);
    } catch (err) {
      console.error("Erreur lors de l'enregistrement du suivi du soin:", err);
    } finally {
      setIsSavingPostSave(false);
    }
  };

  const handleDelete = () => {
    if (!initialTreatment || !onDeleteTreatment || isSubmitting) return;
    setShowDeleteConfirm(true);
  };

  const confirmDeleteAct = async () => {
    if (!initialTreatment || !onDeleteTreatment || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onDeleteTreatment(initialTreatment.id);
      setShowDeleteConfirm(false);
      onClose();
    } catch (err) {
      console.error("Erreur lors de la suppression de l'acte:", err);
      setErrorMessage(
        l === "ar"
          ? "حدث خطأ أثناء الحذف."
          : l === "en"
          ? "An error occurred while deleting."
          : "Une erreur est survenue lors de la suppression."
      );
      setShowDeleteConfirm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const showFourBoxes = !isLockedSpecialty && !isInitialOtherSpecialty;
  const isActeInputLocked =
    !isGeneralAct &&
    isBoxWithCustomEmptyOptions(selectedBox) &&
    !activeCustomSectionKey;
  const showActsDropdownPanel =
    !isGeneralAct &&
    rightPanelMode === "acts" &&
    (filteredActsForSelectedBox.length > 0 || sideActsColumns.length > 0);

  const headerCategory: ClinicalCategory =
    isGeneralAct
      ? "Autre acte général"
      : isLockedSpecialty && !initialTreatment
      ? (category as ClinicalCategory)
      : showActsDropdownPanel && selectedBox
      ? selectedBox
      : acteRealise.trim()
      ? selectedActCategory
      : effectiveCategory;

  const headerGradient =
    headerCategory === "Urgence"
      ? "from-amber-500 to-orange-600"
      : headerCategory === "Visite" || headerCategory === "Visite et urgence"
      ? "from-sky-600 to-blue-700"
      : headerCategory === "Chirurgie"
      ? "from-rose-600 to-rose-700"
      : headerCategory === "Couronne"
      ? "from-indigo-600 to-violet-700"
      : headerCategory === "Parodontologie"
      ? "from-cyan-600 to-teal-700"
      : headerCategory === "Prothèse"
      ? "from-blue-600 to-indigo-700"
      : headerCategory === "Orthodontie"
      ? "from-purple-600 to-violet-700"
      : headerCategory === "Esthétique"
      ? "from-amber-500 to-orange-600"
      : headerCategory === "Autre acte général"
      ? "from-[#0e7490] to-[#155e75]"
      : "from-[#0e7490] to-[#155e75]";

  const modalTitle = initialTreatment
    ? l === "ar"
      ? "تعديل الإجراء"
      : l === "en"
      ? "Edit procedure"
      : "Modifier l'acte"
    : isGeneralAct
    ? l === "ar"
      ? "إجراء عام آخر"
      : l === "en"
      ? "Other general procedure"
      : "Acte général"
    : isProtheseTotaleContext
    ? "Ajouter une séance : Prothèse totale"
    : isProthesePartielleContext
    ? "Ajouter une séance : Prothèse partielle"
    : isBridgeContext
    ? "Ajouter une séance : Bridge"
    : isImplantOnlyContext
    ? "Ajouter une séance : Implant"
    : activeEsthetiqueSubType
    ? `Ajouter une séance : ${activeEsthetiqueSubType}`
    : isLockedSpecialty
    ? l === "ar"
      ? `إضافة إجراء: ${getCategoryDisplayLabel(category)}`
      : l === "en"
      ? `Add procedure: ${getCategoryDisplayLabel(category)}`
      : `Ajouter un acte : ${category}`
    : l === "ar"
    ? "إضافة إجراء"
    : l === "en"
    ? "Add procedure"
    : "Ajouter un acte";

  const renderDesktopLiveToothPreview = () => {
    if (liveToothPreviewData.items.length === 0) return null;
    return (
      <div
        data-testid="live-tooth-preview"
        className="pointer-events-auto flex items-center justify-start flex-wrap gap-2.5 shrink-0 animate-in fade-in zoom-in-95 duration-150"
      >
        {liveToothPreviewData.items.map((tp) => {
          const isSingle = liveToothPreviewData.items.length === 1;
          return (
            <div
              key={`live-tooth-${tp.toothNum}`}
              data-tooth-preview-num={tp.toothNum}
              data-has-treatments={String(tp.hasTreatments)}
              data-is-definitive-filled={String(tp.isDefinitiveFilled)}
              data-is-amalgam-filled={String(tp.isAmalgamFilled)}
              data-is-custom-material-filled={String(tp.isCustomMaterialFilled)}
              data-is-complex-composite={String(tp.isComplexComposite)}
              data-is-onlay={String(tp.isOnlay)}
              data-is-overlay={String(tp.isOverlay)}
              data-is-tenon-post={String(tp.isTenonPost)}
              data-has-coiffage-pulpaire={String(tp.hasCoiffagePulpaire)}
              data-coiffage-kind={tp.coiffageKind || ""}
              data-is-inlay-core={String(tp.isInlayCore)}
              data-is-pulpotec={String(tp.isPulpotec)}
              data-is-root-treated={String(tp.isRootTreated)}
              data-is-canals-medicated={String(tp.isCanalsMedicated)}
              data-is-canals-prepared={String(tp.isCanalsPrepared)}
              data-is-access-cavity={String(tp.isAccessCavity)}
              data-is-temporary-dressing={String(tp.isTemporaryDressing)}
              data-is-open-tooth={String(tp.isOpenTooth)}
              data-is-extracted={String(tp.isExtracted)}
              data-is-implant={String(tp.isImplant)}
              data-is-provisional-crown={String(tp.isProvisionalCrown)}
              data-is-prepared-crown={String(tp.isPreparedCrown)}
              data-category-key={tp.categoryKey || ""}
              className="bg-white border border-slate-200/90 rounded-2xl shadow-xl px-4 py-2.5 flex flex-col items-center justify-center gap-1"
            >
              <AnatomicalToothSvg
                toothNum={tp.toothNum}
                isCarie={tp.isCarie}
                isAbsent={tp.isAbsent}
                isDelabre={tp.isDelabre}
                hasTreatments={tp.hasTreatments}
                isImplant={tp.isImplant}
                isCrownOnImplant={tp.isCrownOnImplant}
                isProvisionalCrown={tp.isProvisionalCrown}
                isPreparedCrown={tp.isPreparedCrown}
                isExtracted={tp.isExtracted}
                extractionType={tp.extractionType}
                isRootTreated={tp.isRootTreated}
                isCanalsMedicated={tp.isCanalsMedicated}
                isCanalsPrepared={tp.isCanalsPrepared}
                isPulpotec={tp.isPulpotec}
                isTemporaryDressing={tp.isTemporaryDressing}
                isOpenTooth={tp.isOpenTooth}
                isAccessCavity={tp.isAccessCavity}
                isDefinitiveFilled={tp.isDefinitiveFilled}
                isAmalgamFilled={tp.isAmalgamFilled}
                isCustomMaterialFilled={tp.isCustomMaterialFilled}
                isComplexComposite={tp.isComplexComposite}
                isOnlay={tp.isOnlay}
                isOverlay={tp.isOverlay}
                isTenonPost={tp.isTenonPost}
                hasCoiffagePulpaire={tp.hasCoiffagePulpaire}
                coiffageKind={tp.coiffageKind}
                isInlayCore={tp.isInlayCore}
                categoryKey={tp.categoryKey}
                tightViewBox={true}
                className={
                  isSingle
                    ? "w-24 sm:w-28 h-[145px] xl:h-[175px]"
                    : "w-18 sm:w-22 h-[125px] xl:h-[145px]"
                }
              />
              <span className="font-mono text-xs font-black text-slate-700 leading-none">
                {tp.toothNum}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  const mainModalNode = (!postSaveTreatment || embedded) && (
        <div
          ref={sectionWrapperRef}
          key="chirurgie-main-modal"
          className={
            embedded
              ? compactHorizontal
                ? "relative w-full flex flex-col items-stretch select-auto"
                : "relative w-full min-h-[calc(100vh-88px)] bg-gradient-to-br from-[#d3dfe9] via-[#e2eaf2] to-[#ccd9e6] flex items-center justify-center lg:justify-start p-3 sm:p-5 select-auto"
              : "fixed inset-0 z-[2500] bg-gradient-to-br from-[#d3dfe9] via-[#e2eaf2] to-[#ccd9e6] flex items-center justify-center lg:justify-start p-2.5 sm:p-3.5 overflow-y-auto select-auto"
          }
        >
        <motion.div
          ref={modalCardRef}
          dir={isRtl ? "rtl" : "ltr"}
          initial={embedded ? false : { opacity: 0, scale: 0.97, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={embedded ? undefined : { opacity: 0, scale: 0.97, y: 10 }}
          transition={{ duration: embedded ? 0 : 0.16 }}
          onClick={(e) => e.stopPropagation()}
          className={`flex flex-col w-full ${
            embedded && compactHorizontal
              ? "max-h-[calc(100vh-76px)] rounded-2xl shadow-xl border border-slate-200/90"
              : embedded
              ? "max-w-2xl lg:max-w-[540px] xl:max-w-[580px] max-h-[calc(100vh-100px)] rounded-3xl shadow-2xl border border-slate-200/80"
              : "max-w-2xl lg:max-w-[540px] xl:max-w-[580px] max-h-[96vh] rounded-3xl shadow-2xl border border-slate-200/80"
          } bg-slate-50 overflow-hidden`}
        >
          {/* En-tête Popup */}
          <div
            className={`${
              compactHorizontal ? "px-3 py-1.5 gap-2" : "px-4 sm:px-5 py-2 gap-3"
            } bg-gradient-to-r ${headerGradient} text-white flex items-center justify-between shrink-0 shadow-md transition-colors duration-200`}
          >
            <div className={`flex items-center ${compactHorizontal ? "gap-2" : "gap-3"} min-w-0`}>
              <div
                className={`${
                  compactHorizontal ? "w-7 h-7 rounded-xl" : "w-9 h-9 rounded-2xl"
                } bg-white/15 backdrop-blur-sm flex items-center justify-center border border-white/20 shrink-0`}
              >
                <Stethoscope size={compactHorizontal ? 15 : 20} className="text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3
                    className={`${
                      compactHorizontal ? "text-xs sm:text-sm" : "text-base sm:text-lg"
                    } font-black uppercase tracking-wider text-white truncate`}
                  >
                    {modalTitle}
                  </h3>
                  {compactHorizontal && initialToothNumber && (
                    <span className="px-1.5 py-0.5 rounded-md bg-white/20 border border-white/30 text-[11px] font-mono font-black text-white leading-none shrink-0">
                      {initialToothNumber}
                    </span>
                  )}
                </div>
                {initialTreatmentOtherDoctor && (
                  <p className="text-xs font-semibold text-white/90 truncate">
                    Réalisé par {initialTreatmentOtherDoctor}
                  </p>
                )}
              </div>
            </div>

            <div className={`flex items-center ${compactHorizontal ? "gap-1.5" : "gap-2"} shrink-0`}>
              {stackPosition && (
                <span
                  className={`${
                    compactHorizontal ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
                  } rounded-lg bg-white/15 border border-white/25 font-black tracking-wide text-white tabular-nums`}
                >
                  {stackPosition.index} / {stackPosition.total}
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20"
                title={
                  embedded && initialToothNumber
                    ? `Retirer la dent ${initialToothNumber}`
                    : l === "ar"
                    ? "إغلاق"
                    : l === "en"
                    ? "Close"
                    : "Fermer"
                }
                aria-label={
                  embedded && initialToothNumber
                    ? `Retirer la dent ${initialToothNumber}`
                    : l === "ar"
                    ? "إغلاق"
                    : l === "en"
                    ? "Close"
                    : "Fermer"
                }
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Corps du Popup */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col flex-1 min-h-0 overflow-hidden"
          >
            <div
              className={`flex-1 overflow-y-auto ${
                compactHorizontal
                  ? "px-2.5 py-2 space-y-2"
                  : "px-3.5 py-2.5 sm:px-4 sm:py-3 space-y-2.5"
              }`}
            >
              {errorMessage && (
                <div className="text-xs sm:text-sm font-bold text-rose-700 flex items-center gap-2 bg-rose-50 p-3 rounded-2xl border border-rose-200 shadow-2xs">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Formulaire colonne unique avec sélecteurs contextuels inline */}
              <div className="space-y-2.5">
                {promptPerformingDoctor && (
                  <PerformingDoctorSelector
                    patientDoctor={patient?.doctor}
                    patientDoctorId={patient?.doctorId}
                    value={selectedPerformingDoctor}
                    onChange={(doc) => {
                      setSelectedPerformingDoctor(doc);
                      setDoctorSelectionError("");
                      if (errorMessage === "Veuillez sélectionner le médecin ayant réalisé cet acte.") {
                        setErrorMessage("");
                      }
                    }}
                    lockedDoctorName={lockedDoctorName}
                    role={role}
                    error={doctorSelectionError}
                    label="Médecin ayant réalisé l'acte"
                  />
                )}

                {/* Carte 1 : Acte sélectionné & Montants */}
                <div
                  className={`bg-white rounded-2xl border border-[#9bbcd0] shadow-xs ${
                    compactHorizontal ? "p-2.5 space-y-2" : "p-3 sm:p-3.5 space-y-2.5"
                  }`}
                >
                  <div
                    className={
                      compactHorizontal
                        ? "grid grid-cols-[74px_1fr] gap-2"
                        : "grid grid-cols-1 sm:grid-cols-[106px_1fr] gap-2.5"
                    }
                  >
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-[#0e4a5f] mb-1.5">
                        {isImplantToothPickerEnabled || isBridgeContext
                          ? "N° Dent(s)"
                          : l === "ar"
                          ? "رقم السن"
                          : l === "en"
                          ? "Tooth No."
                          : "N° Dent(s)"}
                      </label>
                      {isImplantToothPickerEnabled || isBridgeContext ? (
                        <button
                          type="button"
                          data-testid={
                            isImplantToothPickerEnabled
                              ? "implant-tooth-picker-trigger"
                              : "bridge-tooth-picker-trigger"
                          }
                          onClick={() => {
                            setRightPanelMode("none");
                            setDentitionType("permanent");
                            setIsOdontogramOpen(true);
                          }}
                          aria-label={
                            implantTeethLabel.hasSelection
                              ? `Dents sélectionnées : ${implantTeethLabel.display}. Cliquer pour modifier sur l'odontogramme.`
                              : "Choisir les dents sur l'odontogramme"
                          }
                          title={
                            implantTeethLabel.hasSelection
                              ? `Dents : ${implantTeethLabel.display}`
                              : "Cliquer pour choisir les dents sur l'odontogramme"
                          }
                          className={`w-full h-11 px-2.5 rounded-xl border-2 text-sm font-black flex items-center justify-between gap-1.5 transition-all cursor-pointer active:scale-[0.98] ${
                            isImplantToothPickerEnabled
                              ? implantTeethLabel.hasSelection
                                ? "bg-teal-50/90 border-teal-500 text-teal-900 hover:bg-teal-100/80 shadow-xs"
                                : "bg-white border-teal-400 text-teal-700 hover:border-teal-600 hover:bg-teal-50/60 shadow-xs"
                              : implantTeethLabel.hasSelection
                              ? "bg-indigo-50/90 border-indigo-500 text-indigo-900 hover:bg-indigo-100/80 shadow-xs"
                              : "bg-white border-indigo-400 text-indigo-700 hover:border-indigo-600 hover:bg-indigo-50/60 shadow-xs"
                          }`}
                        >
                          <span
                            className={`flex-1 min-w-0 truncate text-center ${
                              implantTeethLabel.hasSelection
                                ? "font-mono text-slate-900"
                                : isImplantToothPickerEnabled
                                ? "text-xs font-extrabold text-teal-700"
                                : "text-xs font-extrabold text-indigo-700"
                            }`}
                          >
                            {implantTeethLabel.display}
                          </span>
                          <LayoutGrid
                            size={15}
                            className={`shrink-0 ${
                              isImplantToothPickerEnabled
                                ? implantTeethLabel.hasSelection
                                  ? "text-teal-700"
                                  : "text-teal-600"
                                : implantTeethLabel.hasSelection
                                ? "text-indigo-700"
                                : "text-indigo-600"
                            }`}
                          />
                        </button>
                      ) : isSingleToothPickerMode ? (
                        <button
                          type="button"
                          data-testid="single-tooth-picker-trigger"
                          onClick={() => {
                            setRightPanelMode("none");
                            setDentitionType(detectDentitionType(toothNumber));
                            setIsOdontogramOpen(true);
                          }}
                          aria-label={
                            selectedTeethList.length > 0
                              ? `Dent sélectionnée : ${selectedTeethList[0]}. Cliquer pour changer le numéro sur l'odontogramme.`
                              : "Cliquer pour choisir une dent sur l'odontogramme"
                          }
                          title="Cliquer pour changer le numéro de dent sur l'odontogramme"
                          className={`w-full h-11 px-2.5 rounded-xl border text-sm font-black flex items-center justify-between gap-1.5 transition-all cursor-pointer active:scale-[0.98] ${
                            selectedTeethList.length > 0
                              ? "bg-cyan-50 border-cyan-400 text-[#0e4a5f] hover:bg-cyan-100 hover:border-[#0e7490] shadow-xs"
                              : "bg-slate-50 border-slate-300 text-slate-600 hover:border-[#0e7490] hover:bg-cyan-50 shadow-xs"
                          }`}
                        >
                          <span
                            className={`flex-1 min-w-0 truncate text-center ${
                              selectedTeethList.length > 0
                                ? "font-mono text-[#0e4a5f]"
                                : "text-xs font-extrabold text-slate-500"
                            }`}
                          >
                            {selectedTeethList.length > 0 ? selectedTeethList[0] : "Choisir"}
                          </span>
                          <LayoutGrid size={15} className="shrink-0 text-[#0e7490]" />
                        </button>
                      ) : (
                        <input
                          type="text"
                          readOnly
                          tabIndex={-1}
                          value={
                            l === "ar"
                              ? "عام"
                              : l === "en"
                              ? "General"
                              : "Générale"
                          }
                          placeholder="—"
                          aria-readonly="true"
                          className="w-full h-11 px-3.5 bg-slate-100 border-2 border-slate-200 rounded-xl text-sm font-black text-slate-700 text-center outline-none cursor-default select-none"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                        {l === "ar"
                          ? "الإجراء المحدد"
                          : l === "en"
                          ? "Selected procedure"
                          : "Acte sélectionné"}
                      </label>
                      {showFourBoxes && !isGeneralAct && !selectedBox ? (
                        <div
                          className={`w-full min-h-11 bg-white border border-slate-300 ring-2 ring-slate-200/50 rounded-xl grid grid-cols-2 ${
                            compactHorizontal ? "" : "sm:grid-cols-[1.15fr_1.2fr_0.82fr_0.72fr]"
                          } divide-x divide-slate-200 overflow-hidden shadow-xs transition-all`}
                        >
                          {FOUR_BOX_META.map((box) => {
                            const segmentColorClass = getActCategorySegmentClass(box.id);
                            const segmentLabel =
                              box.id === "Soin dentaire"
                                ? "Soin et couronne"
                                : box.id === "Couronne"
                                ? "Implant"
                                : getBoxLabel(box.id);
                            return (
                              <button
                                key={box.id}
                                type="button"
                                onClick={() => handleOpenCategoryBox(box.id)}
                                className={`min-h-[42px] h-full px-1.5 py-1 text-[10.5px] sm:text-[11px] font-extrabold leading-tight tracking-tight text-center flex items-center justify-center transition-colors cursor-pointer active:opacity-90 ${segmentColorClass}`}
                              >
                                <span>{segmentLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        (() => {
                          const joinedSelectedActLabels = selectedActNames
                            .map((name) => getClinicalActLabel(name, l))
                            .join(" + ");
                          const isPresetSummaryVisible =
                            selectedActNames.length >= 1 &&
                            !isActSearching &&
                            !activeCustomSectionKey &&
                            acteRealise.trim() === joinedSelectedActLabels.trim();
                          return (
                        <div
                          onClick={() => {
                            let resolvedBox = selectedBox;
                            if (!isGeneralAct) {
                              if (!resolvedBox) {
                                resolvedBox = isLockedSpecialty
                                  ? (category as ClinicalCategory)
                                  : QUICK_BOX_CATEGORIES.includes(effectiveCategory as QuickBoxCategory)
                                  ? (effectiveCategory as QuickBoxCategory)
                                  : "Soin dentaire";
                                setSelectedBox(resolvedBox);
                              }
                              setRightPanelMode("acts");
                            }
                            const nextLocked =
                              !isGeneralAct &&
                              isBoxWithCustomEmptyOptions(resolvedBox) &&
                              !activeCustomSectionKey;
                            if (!nextLocked) {
                              acteInputRef.current?.focus();
                            }
                          }}
                          className={`w-full ${
                            isPresetSummaryVisible
                              ? "min-h-11 py-1.5"
                              : "h-11"
                          } ${compactHorizontal ? "px-2.5 gap-1.5" : "px-3.5 gap-2"} border-2 rounded-xl flex items-center justify-between transition-all ${
                            isActeInputLocked ? "cursor-pointer" : "cursor-text"
                          } ${acteBoxColorClass}`}
                        >
                          {isPresetSummaryVisible && (
                              <span
                                data-testid="selected-acts-summary"
                                className={`flex-1 min-w-0 leading-snug font-black text-white break-words ${
                                  selectedActNames.length >= 2 ? "text-xs" : "text-sm"
                                }`}
                              >
                                {joinedSelectedActLabels}
                              </span>
                            )}
                          <input
                            ref={acteInputRef}
                            type="text"
                            readOnly={isActeInputLocked}
                            value={
                              isPresetSummaryVisible
                                ? joinedSelectedActLabels
                                : acteRealise
                            }
                            onFocus={() => {
                              if (!isGeneralAct) {
                                let resolvedBox = selectedBox;
                                if (!resolvedBox) {
                                  resolvedBox = isLockedSpecialty
                                    ? (category as ClinicalCategory)
                                    : QUICK_BOX_CATEGORIES.includes(effectiveCategory as QuickBoxCategory)
                                    ? (effectiveCategory as QuickBoxCategory)
                                    : "Soin dentaire";
                                  setSelectedBox(resolvedBox);
                                }
                                const nextLocked =
                                  isBoxWithCustomEmptyOptions(resolvedBox) &&
                                  !activeCustomSectionKey;
                                if (nextLocked) {
                                  setIsActSearching(false);
                                  setRightPanelMode("acts");
                                  return;
                                }
                                setIsActSearching(true);
                                setRightPanelMode("acts");
                              }
                            }}
                            onBlur={() => {
                              if (
                                selectedActNames.length >= 1 &&
                                acteRealise.trim() === joinedSelectedActLabels.trim()
                              ) {
                                setIsActSearching(false);
                              }
                            }}
                            onChange={(e) => {
                              if (isActeInputLocked) return;
                              const nextAct = e.target.value;
                              setActeRealise(nextAct);
                              setSelectedActNames((prev) => {
                                if (prev.length === 0) return prev;
                                const typedLower = nextAct.toLowerCase();
                                return prev.filter((name) => {
                                  const rawLower = name.toLowerCase().trim();
                                  const labelLower = getClinicalActLabel(name, l)
                                    .toLowerCase()
                                    .trim();
                                  return (
                                    (rawLower && typedLower.includes(rawLower)) ||
                                    (labelLower && typedLower.includes(labelLower))
                                  );
                                });
                              });
                              setErrorMessage("");
                              if (!isGeneralAct) {
                                setIsActSearching(true);
                                setRightPanelMode("acts");
                              }
                              if (!nextAct.trim()) {
                                setIsActSearching(false);
                                if (rightPanelMode === "prices") setRightPanelMode("none");
                              }
                            }}
                            onKeyDown={(e) => {
                              if (!isGeneralAct && e.key === "Enter" && rightPanelMode === "acts") {
                                e.preventDefault();
                                setRightPanelMode("none");
                              }
                            }}
                            placeholder={
                              isGeneralAct
                                ? l === "ar"
                                  ? "أدخل إجراءً عامًا..."
                                  : l === "en"
                                  ? "Enter a general procedure..."
                                  : "Saisir un acte général..."
                                : isActeInputLocked
                                ? "Choisir un acte ou une case libre..."
                                : l === "ar"
                                ? "أدخل أو اختر إجراءً..."
                                : l === "en"
                                ? "Enter or choose a procedure..."
                                : "Saisir ou choisir un acte..."
                            }
                            className={
                              isPresetSummaryVisible
                                ? "sr-only"
                                : `flex-1 min-w-0 bg-transparent outline-none text-sm font-black ${
                                    isActeInputLocked
                                      ? "cursor-pointer caret-transparent select-none"
                                      : ""
                                  } ${
                                    acteRealise.trim()
                                      ? "text-white placeholder:text-white/70 caret-white"
                                      : "text-slate-900 placeholder:text-slate-400 placeholder:font-semibold"
                                  }`
                            }
                          />
                          <div className="flex items-center gap-1.5 shrink-0">
                            {((showFourBoxes && !isGeneralAct && Boolean(selectedBox)) || Boolean(acteRealise)) && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActeRealise("");
                                  setSelectedActNames([]);
                                  setCustomMaterialName("");
                                  setIsCustomMaterialInputOpen(false);
                                  setCoiffageMaterials({ direct: "", indirect: "" });
                                  setOpenCoiffageInput(null);
                                  setActiveCustomSectionKey(null);
                                  setCustomSectionCategoryOverride(null);
                                  setIsActSearching(false);
                                  if (!hasManuallyEditedPrice) {
                                    setPrice("");
                                    if (!hasManuallyEditedPaid) setPaid("");
                                    if (!hasManuallyEditedToothTotal) {
                                      setToothTotalPrice("");
                                    }
                                  }
                                  setErrorMessage("");
                                  if (showFourBoxes && !isGeneralAct) {
                                    setSelectedBox(null);
                                    setRightPanelMode("none");
                                  } else {
                                    let resolvedBox = selectedBox;
                                    if (!isGeneralAct) {
                                      if (!resolvedBox) {
                                        resolvedBox = category as ClinicalCategory;
                                        setSelectedBox(resolvedBox);
                                      }
                                      setRightPanelMode("acts");
                                    }
                                    if (isGeneralAct || !isBoxWithCustomEmptyOptions(resolvedBox)) {
                                      acteInputRef.current?.focus();
                                    }
                                  }
                                }}
                                className={`${
                                  compactHorizontal ? "px-1.5 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
                                } rounded-lg flex items-center justify-center font-bold transition-colors cursor-pointer shrink-0 ${
                                  acteRealise.trim()
                                    ? "bg-white/20 hover:bg-white/30 text-white"
                                    : "bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-600"
                                }`}
                                title={
                                  showFourBoxes && !isGeneralAct
                                    ? l === "ar"
                                      ? "إلغاء الفئة المحددة"
                                      : l === "en"
                                      ? "Clear selected category"
                                      : "Annuler la catégorie sélectionnée"
                                    : l === "ar"
                                    ? "مسح الإجراء"
                                    : l === "en"
                                    ? "Clear procedure"
                                    : "Effacer l'acte"
                                }
                              >
                                Annuler
                              </button>
                            )}
                          </div>
                        </div>
                          );
                        })()
                      )}
                    </div>
                  </div>

                  {showActsDropdownPanel &&
                    actsSideLayout &&
                    !actsSideLayout.useSideColumns &&
                    (isImplantOnlyContext || selectedBox === "Couronne"
                      ? sideActsColumns.some((col) => col.some((sec) => sec.acts.length > 0))
                      : filteredActsForSelectedBox.length > 0 ||
                        (selectedBox === "Soin dentaire" &&
                          (customCategoryActs.Couronne || []).some(
                            (a) => a.name.trim().length > 0
                          ))) && (
                    <div className="space-y-3 pt-1">
                      <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-3 flex flex-col gap-2 max-h-[260px] overflow-y-auto no-scrollbar">
                        {isImplantOnlyContext || selectedBox === "Couronne"
                          ? sideActsColumns.flat().map((section, secIdx) => {
                              return (
                              <div key={`mobile-implant-sec-${secIdx}`} className="space-y-1.5">
                                <div
                                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                                    section.customCategory === "Couronne"
                                      ? "bg-[#49c980] text-white"
                                      : section.tone === "teal"
                                      ? "bg-teal-600 text-white"
                                      : "bg-indigo-600 text-white"
                                  }`}
                                >
                                  {section.title}
                                </div>
                                {section.acts.map((act, idx) => {
                                  const isSelected = selectedActNames.some(
                                    (n) =>
                                      n.toLowerCase().trim() ===
                                      act.name.toLowerCase().trim()
                                  );
                                  const activeStyle =
                                    section.tone === "teal"
                                      ? "bg-teal-600 border-teal-700 text-white shadow-lg"
                                      : "bg-indigo-600 border-indigo-700 text-white shadow-lg";
                                  const idleStyle =
                                    section.tone === "teal"
                                      ? "bg-white border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 text-slate-800"
                                      : "bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 text-slate-800";
                                  const actShapeIcon = renderActShapeIcon(act.name, "mobile");

                                  return (
                                    <button
                                      key={`mobile-implant-act-${act.name}-${idx}`}
                                      type="button"
                                      onClick={() => {
                                        playOptionClickSound();
                                        handleSelectAct(act);
                                      }}
                                      className={`w-full relative overflow-hidden ${
                                        actShapeIcon
                                          ? "p-0 pr-4 items-stretch"
                                          : "px-4 py-3.5 items-center"
                                      } gap-3 rounded-xl border-2 text-left transition-all cursor-pointer flex justify-between active:scale-[0.99] shrink-0 ${
                                        isSelected ? activeStyle : idleStyle
                                      }`}
                                    >
                                      <div
                                        className={`flex ${
                                          actShapeIcon ? "items-stretch gap-3" : "items-center"
                                        } min-w-0 flex-1`}
                                      >
                                        {actShapeIcon}
                                        <span
                                          className={`text-sm sm:text-base font-extrabold leading-snug ${
                                            actShapeIcon ? "py-3 flex items-center" : ""
                                          }`}
                                        >
                                          {getClinicalActLabel(act.name, l)}
                                        </span>
                                      </div>
                                      {isSelected && (
                                        <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs self-center">
                                          <Check size={12} className="stroke-[3]" />
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                              );
                            })
                          : (() => {
                              const couronneSourceActs =
                                selectedBox === "Soin dentaire"
                                  ? sideActsColumns
                                      .flat()
                                      .filter((sec) => sec.customCategory === "Couronne")
                                      .flatMap((sec) => sec.acts)
                                  : [];
                              const nonCouronneActs = filteredActsForSelectedBox;
                              const couronneEntries = buildCouronneDisplayEntries(
                                couronneSourceActs,
                                false
                              );
                              const nonCouronneEntries =
                                selectedBox === "Soin dentaire"
                                  ? [
                                      ...nonCouronneActs
                                        .filter(
                                          (a) =>
                                            resolveSoinGroup(a) !==
                                            "reconstruction_complexe"
                                        )
                                        .map((act) => ({
                                          kind: "act" as const,
                                          act,
                                          isCouronneSection: false,
                                        })),
                                      ...buildReconstructionDisplayEntries(
                                        nonCouronneActs.filter(
                                          (a) =>
                                            resolveSoinGroup(a) ===
                                            "reconstruction_complexe"
                                        ),
                                        false
                                      ).map((entry) => ({
                                        ...entry,
                                        isCouronneSection: false,
                                      })),
                                    ]
                                  : nonCouronneActs.map((act) => ({
                                      kind: "act" as const,
                                      act,
                                      isCouronneSection: false,
                                    }));
                              return [
                                ...nonCouronneEntries,
                                ...couronneEntries.map((entry) => ({
                                  ...entry,
                                  isCouronneSection: true,
                                })),
                              ];
                            })().map((entry, idx) => {
                          if (entry.kind === "onlay_overlay_group") {
                            const selectedOnlayOverlay = entry.acts.find((a) =>
                              selectedActNames.some(
                                (n) =>
                                  n.toLowerCase().trim() ===
                                  a.name.toLowerCase().trim()
                              )
                            );
                            const isGroupActive = Boolean(selectedOnlayOverlay) || isOnlayOverlayMenuOpen;
                            const groupIcon = renderActShapeIcon(
                              selectedOnlayOverlay?.name || "Onlay",
                              "mobile"
                            );
                            return (
                              <div key={`mobile-onlay-overlay-group-${idx}`} className="space-y-1.5">
                                <button
                                  type="button"
                                  aria-expanded={isOnlayOverlayMenuOpen}
                                  onClick={() => {
                                    playOptionClickSound();
                                    setIsDefinitiveCrownMenuOpen(false);
                                    setIsOnlayOverlayMenuOpen((prev) => !prev);
                                  }}
                                  className={`w-full relative overflow-hidden ${
                                    groupIcon
                                      ? "p-0 pr-3.5 items-stretch"
                                      : "px-4 py-3.5 items-center"
                                  } gap-3 rounded-xl border-2 text-left transition-all cursor-pointer flex justify-between active:scale-[0.99] shrink-0 ${
                                    isGroupActive
                                      ? "bg-indigo-600 border-indigo-700 text-white shadow-lg shadow-indigo-600/20"
                                      : "bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-slate-800"
                                  }`}
                                >
                                  <div
                                    className={`flex ${
                                      groupIcon ? "items-stretch gap-3" : "items-center"
                                    } min-w-0 flex-1`}
                                  >
                                    {groupIcon}
                                    <div
                                      className={`flex flex-col justify-center min-w-0 ${
                                        groupIcon ? "py-2.5" : ""
                                      }`}
                                    >
                                      <span className="text-sm sm:text-base font-extrabold leading-snug">
                                        {entry.label}
                                      </span>
                                      {selectedOnlayOverlay && (
                                        <span className="text-[11px] font-semibold text-indigo-100 truncate">
                                          {getClinicalActLabel(selectedOnlayOverlay.name, l)}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 self-center shrink-0">
                                    {selectedOnlayOverlay && (
                                      <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-xs">
                                        <Check size={12} className="stroke-[3]" />
                                      </span>
                                    )}
                                    <ChevronDown
                                      size={16}
                                      className={`transition-transform duration-150 ${
                                        isOnlayOverlayMenuOpen ? "rotate-180" : ""
                                      }`}
                                    />
                                  </div>
                                </button>
                                {isOnlayOverlayMenuOpen && (
                                  <div className="pl-3 pr-1 py-1.5 space-y-1.5 bg-indigo-50/70 rounded-xl border border-indigo-200/80">
                                    {entry.acts.map((optAct, oIdx) => {
                                      const isOptSelected = selectedActNames.some(
                                        (n) =>
                                          n.toLowerCase().trim() ===
                                          optAct.name.toLowerCase().trim()
                                      );
                                      const optIcon = renderActShapeIcon(
                                        optAct.name,
                                        "mobile"
                                      );
                                      return (
                                        <button
                                          key={`mobile-onlay-overlay-${optAct.name}-${oIdx}`}
                                          type="button"
                                          onClick={() => {
                                            playOptionClickSound();
                                            handleSelectAct(optAct);
                                            setIsOnlayOverlayMenuOpen(false);
                                          }}
                                          className={`w-full relative overflow-hidden ${
                                            optIcon
                                              ? "p-0 pr-3.5 items-stretch"
                                              : "px-3.5 py-2.5 items-center"
                                          } gap-3 rounded-xl border-2 text-left transition-all cursor-pointer flex justify-between active:scale-[0.99] shrink-0 ${
                                            isOptSelected
                                              ? "bg-indigo-600 border-indigo-700 text-white shadow-md"
                                              : "bg-white border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 text-slate-800"
                                          }`}
                                        >
                                          <div
                                            className={`flex ${
                                              optIcon ? "items-stretch gap-2.5" : "items-center"
                                            } min-w-0 flex-1`}
                                          >
                                            {optIcon}
                                            <span
                                              className={`text-sm font-bold leading-snug ${
                                                optIcon ? "py-2.5 flex items-center" : ""
                                              }`}
                                            >
                                              {getClinicalActLabel(optAct.name, l)}
                                            </span>
                                          </div>
                                          {isOptSelected && (
                                            <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 self-center shadow-xs">
                                              <Check size={12} className="stroke-[3]" />
                                            </span>
                                          )}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          }
                          if (entry.kind === "definitive_group") {
                            const selectedCrown = entry.acts.find((a) =>
                              selectedActNames.some(
                                (n) =>
                                  n.toLowerCase().trim() ===
                                  a.name.toLowerCase().trim()
                              )
                            );
                            const selectedCustomCrownRaw = selectedActNames.find((n) =>
                              isCustomDefinitiveCrownActName(n)
                            );
                            const selectedCustomCrownLabel = selectedCustomCrownRaw
                              ? extractCustomDefinitiveCrownLabel(selectedCustomCrownRaw)
                              : "";
                            const hasAnyDefinitiveCrown =
                              Boolean(selectedCrown) || Boolean(selectedCustomCrownRaw);
                            const isGroupActive =
                              hasAnyDefinitiveCrown || isDefinitiveCrownMenuOpen;
                            const crownPreviewIcon = renderActShapeIcon(
                              selectedCrown?.name || "Couronne zircone",
                              "mobile"
                            );
                            return (
                              <div key={`mobile-definitive-crown-group-${idx}`} className="space-y-1.5">
                                <button
                                  type="button"
                                  aria-expanded={isDefinitiveCrownMenuOpen}
                                  onClick={() => {
                                    playOptionClickSound();
                                    setIsDefinitiveCrownMenuOpen((prev) => !prev);
                                  }}
                                  className={`w-full relative overflow-hidden ${
                                    crownPreviewIcon
                                      ? "p-0 pr-3.5 items-stretch"
                                      : "px-4 py-3.5 items-center"
                                  } gap-3 rounded-xl border-2 text-left transition-all cursor-pointer flex justify-between active:scale-[0.99] shrink-0 ${
                                    isGroupActive
                                      ? "bg-indigo-600 border-indigo-700 text-white shadow-lg shadow-indigo-600/20"
                                      : "bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-slate-800"
                                  }`}
                                >
                                  <div
                                    className={`flex ${
                                      crownPreviewIcon ? "items-stretch gap-3" : "items-center"
                                    } min-w-0 flex-1`}
                                  >
                                    {crownPreviewIcon}
                                    <div
                                      className={`flex flex-col justify-center min-w-0 ${
                                        crownPreviewIcon ? "py-2.5" : ""
                                      }`}
                                    >
                                      <span className="text-sm sm:text-base font-extrabold leading-snug">
                                        {entry.label}
                                      </span>
                                      {selectedCrown ? (
                                        <span className="text-[11px] font-semibold text-indigo-100 truncate">
                                          {getClinicalActLabel(selectedCrown.name, l)}
                                        </span>
                                      ) : selectedCustomCrownLabel ? (
                                        <span className="text-[11px] font-semibold text-indigo-100 truncate">
                                          {selectedCustomCrownLabel}
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 self-center shrink-0">
                                    {hasAnyDefinitiveCrown && (
                                      <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-xs">
                                        <Check size={12} className="stroke-[3]" />
                                      </span>
                                    )}
                                    <ChevronDown
                                      size={16}
                                      className={`transition-transform duration-150 ${
                                        isDefinitiveCrownMenuOpen ? "rotate-180" : ""
                                      }`}
                                    />
                                  </div>
                                </button>
                                {isDefinitiveCrownMenuOpen && (
                                  <div className="pl-3 pr-1 py-1.5 space-y-1.5 bg-indigo-50/70 rounded-xl border border-indigo-200/80">
                                    {entry.acts.map((crownAct, cIdx) => {
                                      const isCrownSelected = selectedActNames.some(
                                        (n) =>
                                          n.toLowerCase().trim() ===
                                          crownAct.name.toLowerCase().trim()
                                      );
                                      const crownIcon = renderActShapeIcon(
                                        crownAct.name,
                                        "mobile"
                                      );
                                      return (
                                        <button
                                          key={`mobile-def-crown-${crownAct.name}-${cIdx}`}
                                          type="button"
                                          onClick={() => {
                                            playOptionClickSound();
                                            setCustomDefinitiveCrownName("");
                                            handleSelectAct(crownAct);
                                            setIsDefinitiveCrownMenuOpen(false);
                                          }}
                                          className={`w-full relative overflow-hidden ${
                                            crownIcon
                                              ? "p-0 pr-3.5 items-stretch"
                                              : "px-3.5 py-2.5 items-center"
                                          } gap-3 rounded-xl border-2 text-left transition-all cursor-pointer flex justify-between active:scale-[0.99] shrink-0 ${
                                            isCrownSelected
                                              ? "bg-indigo-600 border-indigo-700 text-white shadow-md"
                                              : "bg-white border-indigo-200 hover:border-indigo-400 hover:bg-indigo-50 text-slate-800"
                                          }`}
                                        >
                                          <div
                                            className={`flex ${
                                              crownIcon ? "items-stretch gap-2.5" : "items-center"
                                            } min-w-0 flex-1`}
                                          >
                                            {crownIcon}
                                            <span
                                              className={`text-sm font-bold leading-snug ${
                                                crownIcon ? "py-2.5 flex items-center" : ""
                                              }`}
                                            >
                                              {getClinicalActLabel(crownAct.name, l)}
                                            </span>
                                          </div>
                                          {isCrownSelected && (
                                            <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 self-center shadow-xs">
                                              <Check size={12} className="stroke-[3]" />
                                            </span>
                                          )}
                                        </button>
                                      );
                                    })}
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="bg-white rounded-xl border-2 border-emerald-400 p-2 flex items-center gap-1.5 shadow-sm"
                                    >
                                      <input
                                        type="text"
                                        data-testid="custom-definitive-crown-input-mobile"
                                        value={customDefinitiveCrownName}
                                        onChange={(e) =>
                                          handleCustomDefinitiveCrownInputChange(
                                            e.target.value
                                          )
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            e.preventDefault();
                                            setIsDefinitiveCrownMenuOpen(false);
                                          }
                                        }}
                                        placeholder="Autre type de couronne..."
                                        aria-label="Autre type de couronne"
                                        className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-bold text-slate-900 placeholder:text-slate-400 bg-slate-50 rounded-lg border border-slate-200 focus:border-emerald-500 outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => setIsDefinitiveCrownMenuOpen(false)}
                                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shrink-0"
                                      >
                                        OK
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          }

                          const act = entry.act;
                          const isAutreMateriauBtn =
                            act.name.toLowerCase().trim() ===
                            AUTRE_MATERIAU_ACT_NAME.toLowerCase();
                          const coiffageKind = getCoiffageKind(act.name);
                          const isSelected = isAutreMateriauBtn
                            ? selectedActNames.some((n) => isCustomMaterialActName(n))
                            : coiffageKind
                            ? selectedActNames.some(
                                (n) => getCoiffageKind(n) === coiffageKind
                              )
                            : selectedActNames.some(
                                (n) => n.toLowerCase().trim() === act.name.toLowerCase().trim()
                              );
                          const isTemporaryCuretageAct = isCuretagePansementActName(act.name);
                          const isProvisionalCrownAct = isCouronneProvisoireActName(act.name);
                          const isCouronneAct = act.category === "Couronne";
                          const activeStyle = isTemporaryCuretageAct
                            ? "bg-[#d9772c] border-[#b45309] text-white shadow-lg"
                            : isProvisionalCrownAct
                            ? "bg-[#eab308] border-[#a16207] text-slate-950 shadow-lg ring-2 ring-yellow-200"
                            : isAutreMateriauBtn
                            ? "bg-teal-600 border-teal-700 text-white shadow-lg shadow-teal-600/20"
                            : isCouronneAct
                            ? "bg-indigo-600 border-indigo-700 text-white shadow-lg shadow-indigo-600/20"
                            : activeBoxMeta?.actSelected ||
                              "bg-emerald-600 border-emerald-700 text-white shadow-lg";
                          const idleStyle = isTemporaryCuretageAct
                            ? "bg-[#ee9d61] border-[#d9772c]/70 hover:bg-[#e58b48] text-slate-950"
                            : isProvisionalCrownAct
                            ? "bg-[#fef08a] border-[#eab308]/80 hover:bg-[#fde047] text-slate-950"
                            : isAutreMateriauBtn
                            ? "bg-white border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 text-slate-800"
                            : isCouronneAct
                            ? "bg-white border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 text-slate-800"
                            : activeBoxMeta?.actHover ||
                              "bg-white border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 text-slate-800";

                          const actShapeIcon = renderActShapeIcon(act.name, "mobile");

                          return (
                            <div
                              key={`mobile-act-${act.category}-${act.name}-${idx}`}
                              className="flex flex-col gap-1.5 shrink-0"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  playOptionClickSound();
                                  isAutreMateriauBtn
                                    ? handleClickAutreMateriauAct(act)
                                    : coiffageKind
                                    ? handleClickCoiffageAct(act, coiffageKind)
                                    : handleSelectAct(act);
                                }}
                                className={`w-full relative overflow-hidden ${
                                  actShapeIcon
                                    ? "p-0 pr-3.5 items-stretch"
                                    : "px-4 py-3.5 items-center"
                                } gap-3 rounded-xl border-2 text-left transition-all cursor-pointer flex justify-between active:scale-[0.99] shrink-0 ${
                                  isSelected ? activeStyle : idleStyle
                                }`}
                              >
                                <div
                                  className={`flex ${
                                    actShapeIcon ? "items-stretch gap-3" : "items-center"
                                  } min-w-0 flex-1`}
                                >
                                  {actShapeIcon}
                                  <div
                                    className={`flex flex-col justify-center min-w-0 ${
                                      actShapeIcon ? "py-2.5" : ""
                                    }`}
                                  >
                                    <span className="text-sm sm:text-base font-extrabold leading-snug">
                                      {getClinicalActLabel(act.name, l)}
                                    </span>
                                    {isAutreMateriauBtn &&
                                      isSelected &&
                                      customMaterialName.trim() && (
                                        <span className="text-xs font-semibold text-teal-100 leading-tight truncate">
                                          {customMaterialName.trim()}
                                        </span>
                                      )}
                                    {coiffageKind &&
                                      isSelected &&
                                      coiffageMaterials[coiffageKind].trim() && (
                                        <span className="text-xs font-semibold text-emerald-100 leading-tight truncate">
                                          {coiffageMaterials[coiffageKind].trim()}
                                        </span>
                                      )}
                                  </div>
                                </div>
                                {isSelected && (
                                  <span
                                    className={`w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs ${
                                      actShapeIcon ? "self-center" : ""
                                    }`}
                                  >
                                    <Check size={12} className="stroke-[3]" />
                                  </span>
                                )}
                              </button>
                              {isAutreMateriauBtn && isCustomMaterialInputOpen && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="bg-white rounded-xl border-2 border-teal-500 p-2 shadow-md flex items-center gap-2"
                                >
                                  <input
                                    ref={customMaterialInputRef}
                                    type="text"
                                    data-testid="custom-material-input"
                                    value={customMaterialName}
                                    onChange={(e) =>
                                      handleCustomMaterialInputChange(
                                        e.target.value,
                                        act
                                      )
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        setIsCustomMaterialInputOpen(false);
                                      }
                                    }}
                                    placeholder="Nom du matériau (ex : CVI, Biodentine...)"
                                    className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-bold text-slate-900 placeholder:text-slate-400 bg-teal-50/40 rounded-lg border border-teal-200 focus:border-teal-600 outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setIsCustomMaterialInputOpen(false)}
                                    className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer shrink-0"
                                  >
                                    OK
                                  </button>
                                </div>
                              )}
                              {coiffageKind && openCoiffageInput === coiffageKind && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="bg-white rounded-xl border-2 border-emerald-500 p-2 shadow-md flex items-center gap-2"
                                >
                                  <input
                                    ref={coiffageInputRef}
                                    type="text"
                                    data-testid={`coiffage-${coiffageKind}-input`}
                                    value={coiffageMaterials[coiffageKind]}
                                    onChange={(e) =>
                                      handleCoiffageInputChange(
                                        coiffageKind,
                                        e.target.value,
                                        act
                                      )
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        setOpenCoiffageInput(null);
                                      }
                                    }}
                                    placeholder="Matériau (ex : MTA, Biodentine)"
                                    className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-bold text-slate-900 placeholder:text-slate-400 bg-emerald-50/40 rounded-lg border border-emerald-200 focus:border-emerald-600 outline-none"
                                  />
                                  <button
                                    type="button"
                                    data-testid={`coiffage-${coiffageKind}-ok`}
                                    onClick={() => setOpenCoiffageInput(null)}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer shrink-0"
                                  >
                                    OK
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {liveToothPreviewData.items.length > 0 &&
                    !actsSideLayout?.useSideColumns && (
                      <div
                        data-testid="live-tooth-preview-mobile"
                        className="flex items-center justify-start flex-wrap gap-2 pt-1"
                      >
                        {liveToothPreviewData.items.map((tp) => (
                          <div
                            key={`mobile-preview-${tp.toothNum}`}
                            className={`bg-white border border-slate-200 rounded-xl flex items-center justify-center shadow-sm ${
                              compactHorizontal
                                ? "flex-row gap-2 px-2.5 py-1"
                                : "flex-col gap-0.5 px-2.5 py-1.5"
                            }`}
                          >
                            <AnatomicalToothSvg
                              toothNum={tp.toothNum}
                              isCarie={tp.isCarie}
                              isAbsent={tp.isAbsent}
                              isDelabre={tp.isDelabre}
                              hasTreatments={tp.hasTreatments}
                              isImplant={tp.isImplant}
                              isCrownOnImplant={tp.isCrownOnImplant}
                              isProvisionalCrown={tp.isProvisionalCrown}
                              isPreparedCrown={tp.isPreparedCrown}
                              isExtracted={tp.isExtracted}
                              extractionType={tp.extractionType}
                              isRootTreated={tp.isRootTreated}
                              isCanalsMedicated={tp.isCanalsMedicated}
                              isCanalsPrepared={tp.isCanalsPrepared}
                              isPulpotec={tp.isPulpotec}
                              isTemporaryDressing={tp.isTemporaryDressing}
                              isOpenTooth={tp.isOpenTooth}
                              isAccessCavity={tp.isAccessCavity}
                              isDefinitiveFilled={tp.isDefinitiveFilled}
                              isAmalgamFilled={tp.isAmalgamFilled}
                              isCustomMaterialFilled={tp.isCustomMaterialFilled}
                              isComplexComposite={tp.isComplexComposite}
                              isOnlay={tp.isOnlay}
                              isOverlay={tp.isOverlay}
                              isTenonPost={tp.isTenonPost}
                              hasCoiffagePulpaire={tp.hasCoiffagePulpaire}
                              coiffageKind={tp.coiffageKind}
                              isInlayCore={tp.isInlayCore}
                              categoryKey={tp.categoryKey}
                              tightViewBox={true}
                              className={compactHorizontal ? "w-7 h-9" : "w-11 h-14"}
                            />
                            <span className="font-mono text-[10px] font-black text-slate-700 leading-none">
                              {tp.toothNum}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <>
                      {/* Champ : Somme totale de l'acte & Reste */}
                      <div
                        className={
                          compactHorizontal
                            ? "grid grid-cols-2 gap-2"
                            : "grid grid-cols-1 sm:grid-cols-2 gap-4 items-start"
                        }
                      >
                        <div ref={toothTotalFieldRef}>
                          <div className="h-6 flex items-center justify-between gap-1.5 mb-1.5">
                            <label
                              htmlFor={toothTotalInputId}
                              className="text-xs font-black uppercase tracking-wider text-sky-800 cursor-pointer truncate"
                              title={`Somme totale de l'acte (${currency})`}
                            >
                              {`Somme totale de l'acte (${currency})`}
                            </label>
                          </div>
                          <div
                            ref={toothTotalInputBoxRef}
                            onClick={() => {
                              toothTotalInputRef.current?.focus();
                              setRightPanelMode("toothTotalPrices");
                            }}
                            className={`relative w-full h-11 rounded-xl border transition-all cursor-text bg-sky-50/70 ${
                              rightPanelMode === "toothTotalPrices"
                                ? "border-sky-600 ring-2 ring-sky-500/20"
                                : "border-sky-300 focus-within:border-sky-600 focus-within:ring-2 focus-within:ring-sky-500/20"
                            }`}
                          >
                            <input
                              ref={toothTotalInputRef}
                              id={toothTotalInputId}
                              type="text"
                              inputMode="numeric"
                              autoComplete="off"
                              value={
                                isToothTotalFreeSelected
                                  ? "Gratuit"
                                  : toothTotalPrice === 0
                                  ? "0"
                                  : toothTotalPrice
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                setRightPanelMode("toothTotalPrices");
                              }}
                              onFocus={(e) => {
                                setRightPanelMode("toothTotalPrices");
                                if (isToothTotalFreeSelected) {
                                  e.target.select();
                                } else if (toothTotalPrice === 0) {
                                  setToothTotalPrice("");
                                } else {
                                  e.target.select();
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && rightPanelMode === "toothTotalPrices") {
                                  e.preventDefault();
                                  setRightPanelMode("none");
                                }
                              }}
                              onChange={(e) => {
                                setHasManuallyEditedToothTotal(true);
                                setIsToothTotalFreeSelected(false);
                                const cleanDigits = e.target.value.replace(/\D/g, "");
                                const nextVal: number | "" = !cleanDigits
                                  ? ""
                                  : parseInt(cleanDigits, 10);
                                setToothTotalPrice(nextVal);
                                if (!hasManuallyEditedPrice) {
                                  setPrice(nextVal);
                                  setIsFreeSelected(false);
                                }
                              }}
                              placeholder="0"
                              className={`w-full h-full pl-3.5 text-base font-black bg-transparent outline-none ${
                                isToothTotalFreeSelected
                                  ? "pr-3.5 text-emerald-700"
                                  : "pr-11 font-mono text-sky-950"
                              }`}
                            />
                            {!isToothTotalFreeSelected && (
                              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-black pointer-events-none text-sky-700">
                                {currency}
                              </span>
                            )}
                          </div>
                        </div>

                        <div>
                          <div className="h-6 flex items-center justify-between mb-1.5">
                            <span
                              className={`${
                                compactHorizontal ? "text-[11px] truncate" : "text-xs"
                              } font-black uppercase tracking-wider ${
                                toothReste > 0 ? "text-rose-700" : "text-emerald-700"
                              }`}
                            >
                              {compactHorizontal ? "Reste" : `Reste (${currency})`}
                            </span>
                          </div>
                          <div
                            data-testid="reste-display-box"
                            className={`w-full h-11 ${
                              compactHorizontal ? "px-2.5 text-sm" : "px-3.5 text-base"
                            } border rounded-xl flex items-center justify-between font-mono font-black select-none ${
                              toothReste > 0
                                ? "bg-rose-50 border-rose-300 text-rose-700"
                                : "bg-emerald-50 border-emerald-300 text-emerald-800"
                            }`}
                          >
                            <span className="truncate">{toothReste.toLocaleString("fr-FR")}</span>
                            <span
                              className={`${
                                compactHorizontal ? "text-[10px]" : "text-xs"
                              } font-black opacity-80 shrink-0 ml-1`}
                            >
                              {currency}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Montants : Prix payé & Tarifs rapides */}
                      <div
                        className={
                          compactHorizontal
                            ? "grid grid-cols-1 gap-2"
                            : "grid grid-cols-1 sm:grid-cols-2 gap-4 items-start"
                        }
                      >
                        <div ref={paidFieldRef}>
                          <div className={`h-6 flex items-center justify-between ${compactHorizontal ? "gap-1" : "gap-2"} mb-1.5`}>
                            <label
                              className={`${
                                compactHorizontal ? "text-[11px] truncate" : "text-xs"
                              } font-black uppercase tracking-wider text-emerald-800`}
                            >
                              {compactHorizontal
                                ? "Payé"
                                : l === "ar"
                                ? `المبلغ المدفوع (${currency})`
                                : l === "en"
                                ? `Amount paid (${currency})`
                                : `Prix payé (${currency})`}
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const remaining =
                                  numToothTotal > 0
                                    ? Math.max(0, numToothTotal - existingPaidOnTooth)
                                    : price === ""
                                    ? 0
                                    : Number(price) || 0;
                                setPaid(remaining);
                                setHasManuallyEditedPaid(false);
                                setRightPanelMode("none");
                              }}
                              className={`${
                                compactHorizontal ? "text-[10px] px-1.5" : "text-[11px] px-2.5"
                              } font-black uppercase text-emerald-800 hover:text-white hover:bg-emerald-600 bg-emerald-100 border border-emerald-300 hover:border-emerald-600 py-0.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 active:scale-95 shrink-0`}
                              title={
                                l === "ar"
                                  ? "تسديد كامل المبلغ"
                                  : l === "en"
                                  ? "Pay full amount"
                                  : "Régler la totalité du montant"
                              }
                            >
                              <Check size={11} className="stroke-[3]" />
                              {l === "ar" ? "تسديد" : l === "en" ? "Settle" : "Régler"}
                            </button>
                          </div>
                          <div className="relative">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={paid === 0 ? "0" : paid}
                              onClick={() => setRightPanelMode("paidPrices")}
                              onFocus={(e) => {
                                setRightPanelMode("paidPrices");
                                if (paid === 0) {
                                  setPaid("");
                                } else {
                                  e.target.select();
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" && rightPanelMode === "paidPrices") {
                                  e.preventDefault();
                                  setRightPanelMode("none");
                                }
                              }}
                              onBlur={() => {
                                if (paid === "") {
                                  setPaid(0);
                                }
                              }}
                              onChange={(e) => {
                                setHasManuallyEditedPaid(true);
                                const cleanDigits = e.target.value.replace(/\D/g, "");
                                if (!cleanDigits) {
                                  setPaid("");
                                } else {
                                  setPaid(parseInt(cleanDigits, 10));
                                }
                              }}
                              placeholder="0"
                              className={`w-full h-11 ${
                                compactHorizontal
                                  ? "pl-2.5 pr-8 text-sm"
                                  : "pl-3.5 pr-11 text-base"
                              } border rounded-xl font-black outline-none transition-all font-mono ${
                                rightPanelMode === "paidPrices"
                                  ? "bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20"
                                  : "bg-emerald-50/60 border-emerald-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                              } ${numPaid > 0 ? "text-emerald-800" : "text-emerald-950"}`}
                            />
                            <span
                              className={`absolute ${
                                compactHorizontal ? "right-2 text-[10px]" : "right-3.5 text-xs"
                              } top-1/2 -translate-y-1/2 font-black pointer-events-none text-emerald-700`}
                            >
                              {currency}
                            </span>
                          </div>
                        </div>

                        {toothTotalPricesList.length > 0 &&
                          (rightPanelMode === "toothTotalPrices" ||
                            (!isToothTotalFreeSelected &&
                              !(toothTotalPrice !== "" && Number(toothTotalPrice) > 0))) && (
                          <div
                            ref={priceDropdownRef}
                            data-price-dropdown="true"
                            data-testid="tooth-total-quick-prices"
                            className="min-w-0 animate-in fade-in duration-150"
                          >
                            {!compactHorizontal && (
                              <div className="h-6 flex items-center justify-between mb-1.5">
                                <span className="text-xs font-black uppercase tracking-wider text-slate-700 truncate">
                                  {`Tarifs rapides (${currency})`}
                                </span>
                              </div>
                            )}
                            <div
                              className={`grid ${
                                compactHorizontal ? "grid-cols-3 gap-1" : "grid-cols-3 gap-1.5"
                              } max-h-[160px] overflow-y-auto no-scrollbar`}
                            >
                              {toothTotalPricesList.map((pVal, pIdx) => {
                                const isPriceChosen =
                                  pVal === 0
                                    ? isToothTotalFreeSelected
                                    : !isToothTotalFreeSelected &&
                                      toothTotalPrice !== "" &&
                                      Number(toothTotalPrice) === pVal;
                                return (
                                  <button
                                    key={`inline-tooth-total-price-${pVal}-${pIdx}`}
                                    type="button"
                                    onClick={() => handleSelectToothTotalPrice(pVal)}
                                    aria-pressed={isPriceChosen}
                                    title={
                                      pVal === 0
                                        ? "Gratuit"
                                        : `${pVal.toLocaleString("fr-FR")} ${currency}`
                                    }
                                    className={`${
                                      compactHorizontal
                                        ? "h-7 px-1 text-[11px]"
                                        : "h-7 px-2 text-xs"
                                    } rounded-lg border font-mono font-extrabold transition-all cursor-pointer flex items-center justify-center active:scale-[0.97] truncate ${getQuickTariffButtonClass(
                                      pVal,
                                      isPriceChosen
                                    )}`}
                                  >
                                    <span className="truncate">
                                      {pVal === 0
                                        ? "Gratuit"
                                        : pVal.toLocaleString("fr-FR")}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>

                      {rightPanelMode === "paidPrices" && paidPricesList.length > 0 && (
                        <div
                          ref={paidDropdownRef}
                          data-testid="paid-quick-prices"
                          className="min-w-0 animate-in fade-in duration-150"
                        >
                          {!compactHorizontal && (
                            <div className="h-5 flex items-center justify-between mb-1">
                              <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 truncate">
                                {`Montants rapides (${currency})`}
                              </span>
                            </div>
                          )}
                          <div
                            className={`grid ${
                              compactHorizontal
                                ? "grid-cols-3 gap-1"
                                : "grid-cols-3 sm:grid-cols-4 gap-1.5"
                            } max-h-[160px] overflow-y-auto no-scrollbar`}
                          >
                            {paidPricesList.map((pVal, pIdx) => {
                              const isPaidChosen = paid !== "" && Number(paid) === pVal;
                              const isFullRemaining =
                                numToothTotal > 0 &&
                                pVal === Math.max(0, numToothTotal - existingPaidOnTooth);
                              return (
                                <button
                                  key={`inline-paid-price-${pVal}-${pIdx}`}
                                  type="button"
                                  onClick={() => handleSelectPaidQuickPrice(pVal)}
                                  aria-pressed={isPaidChosen}
                                  title={`${pVal.toLocaleString("fr-FR")} ${currency}`}
                                  className={`${
                                    compactHorizontal
                                      ? "h-7 px-1 text-[11px]"
                                      : "h-7 px-2 text-xs"
                                  } rounded-lg border font-mono font-extrabold transition-all cursor-pointer flex items-center justify-center active:scale-[0.97] truncate ${
                                    isPaidChosen
                                      ? "bg-emerald-600 border-emerald-600 text-white shadow-xs"
                                      : isFullRemaining
                                      ? "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-600 hover:text-white hover:border-emerald-600"
                                      : "bg-[#f4f8fb] border-[#cbdce6] text-[#0e4a5f] hover:bg-[#e3edf5] hover:border-[#0e7490]"
                                  }`}
                                >
                                  <span className="truncate">{pVal.toLocaleString("fr-FR")}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {rightPanelMode === "prices" &&
                        !isGeneralAct &&
                        prixAPayerOptions.length > 0 &&
                        priceDropdownPos &&
                        !priceDropdownPos.useSideColumn && (
                          <div
                            data-price-dropdown="true"
                            className="pt-1 animate-in fade-in slide-in-from-top-1 duration-150"
                          >
                            <div className="bg-white rounded-xl border border-slate-200 shadow-md p-1.5 grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-[180px] overflow-y-auto no-scrollbar">
                              {prixAPayerOptions.map((pVal, pIdx) => {
                                const isPriceChosen =
                                  pVal === 0
                                    ? isFreeSelected
                                    : !isFreeSelected && price !== "" && Number(price) === pVal;
                                const isRemainingOption =
                                  remainingBalanceForPriceOption > 0 &&
                                  pIdx === prixAPayerOptions.length - 1 &&
                                  pVal === remainingBalanceForPriceOption;
                                return (
                                  <button
                                    key={`mobile-price-${pVal}-${pIdx}`}
                                    type="button"
                                    onClick={() => handleSelectInPlacePrice(pVal)}
                                    className={`w-full px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between gap-1.5 active:scale-[0.98] ${
                                      isPriceChosen
                                        ? "bg-amber-500 text-white"
                                        : "text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                                    }`}
                                  >
                                    <span className="font-mono text-xs font-bold truncate">
                                      {pVal === 0
                                        ? l === "ar"
                                          ? "مجاني"
                                          : l === "en"
                                          ? "Free"
                                          : "Gratuit"
                                        : `${pVal.toLocaleString("fr-FR")} ${currency}`}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {isRemainingOption && (
                                        <span
                                          className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                            isPriceChosen
                                              ? "bg-white/25 text-white"
                                              : "bg-amber-100 text-amber-700"
                                          }`}
                                        >
                                          {l === "ar" ? "الباقي" : l === "en" ? "Remaining" : "Reste"}
                                        </span>
                                      )}
                                      {isPriceChosen && (
                                        <Check size={12} className="stroke-[2.5] shrink-0" />
                                      )}
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                    </>
                </div>

                {/* Carte 2 : Date, Prochain RDV & Observation */}
                  <div
                    className={`bg-white rounded-2xl border border-[#9bbcd0] shadow-xs ${
                      compactHorizontal ? "p-2.5 space-y-2" : "p-3 sm:p-3.5 space-y-2.5"
                    }`}
                  >
                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-sky-800 mb-1.5">
                        {l === "ar" ? "التاريخ" : l === "en" ? "Date" : "Date"}
                      </label>
                      <input
                        type="date"
                        value={date}
                        onFocus={() => {
                          if (rightPanelMode !== "none") setRightPanelMode("none");
                        }}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full h-11 px-3 bg-sky-50/50 border border-sky-200 rounded-xl text-sm font-bold text-slate-900 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={prochainRdvInputId}
                        className="block text-xs font-black uppercase tracking-wider text-indigo-800 mb-1.5"
                      >
                        Prochain RDV
                      </label>
                      <div
                        onClick={() => {
                          setIsProchainRdvSearching(false);
                          setRightPanelMode("prochainRdv");
                          prochainRdvInputRef.current?.focus();
                        }}
                        className={`w-full h-11 px-3.5 bg-indigo-50/50 border rounded-xl flex items-center justify-between gap-2 transition-all cursor-text ${
                          rightPanelMode === "prochainRdv"
                            ? "border-indigo-500 ring-2 ring-indigo-500/15"
                            : "border-indigo-200 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15"
                        }`}
                      >
                        <Calendar size={15} className="text-indigo-600 shrink-0 pointer-events-none" />
                        <input
                          ref={prochainRdvInputRef}
                          id={prochainRdvInputId}
                          type="text"
                          value={prochainRdv}
                          onFocus={() => {
                            setIsProchainRdvSearching(false);
                            setRightPanelMode("prochainRdv");
                          }}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            setProchainRdv(nextVal);
                            setIsProchainRdvSearching(Boolean(nextVal.trim()));
                            setRightPanelMode("prochainRdv");
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && rightPanelMode === "prochainRdv") {
                              e.preventDefault();
                              setRightPanelMode("none");
                            }
                          }}
                          placeholder={prochainRdvPlaceholder}
                          className="flex-1 min-w-0 bg-transparent outline-none text-sm font-medium text-slate-900 placeholder:text-slate-400"
                        />
                        {prochainRdv && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setProchainRdv("");
                              setIsProchainRdvSearching(false);
                              setRightPanelMode("prochainRdv");
                              prochainRdvInputRef.current?.focus();
                            }}
                            className="w-6 h-6 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            title="Effacer le prochain RDV"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {rightPanelMode === "prochainRdv" &&
                      filteredProchainRdvOptions.length > 0 &&
                      actsSideLayout &&
                      !actsSideLayout.useSideColumns && (
                        <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-3 flex flex-col gap-2 max-h-[240px] overflow-y-auto no-scrollbar">
                          {filteredProchainRdvOptions.map((optLabel, idx) => {
                            const isSelected =
                              prochainRdv.toLowerCase().trim() ===
                              optLabel.toLowerCase().trim();
                            const actShapeIcon = renderActShapeIcon(optLabel, "sm");
                            return (
                              <button
                                key={`mobile-prochain-rdv-${optLabel}-${idx}`}
                                type="button"
                                onClick={() => {
                                  setProchainRdv(optLabel);
                                  setIsProchainRdvSearching(false);
                                  setRightPanelMode("none");
                                }}
                                className={`w-full relative px-4 py-3 gap-3 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center justify-between active:scale-[0.99] shrink-0 ${
                                  isSelected
                                    ? "bg-[#1930a0] border-[#0f2178] text-white shadow-lg"
                                    : "bg-white border-blue-200 hover:border-[#1930a0] hover:bg-blue-50/50 text-slate-800"
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {actShapeIcon}
                                  <span className="text-sm font-extrabold leading-snug truncate">
                                    {getClinicalActLabel(optLabel, l)}
                                  </span>
                                </div>
                                {isSelected && (
                                  <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs">
                                    <Check size={12} className="stroke-[3]" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                    <div>
                      <label className="block text-xs font-black uppercase tracking-wider text-amber-800 mb-1.5">
                        {l === "ar" ? "الملاحظات" : l === "en" ? "Notes" : "Observation"}
                      </label>
                      <textarea
                        rows={2}
                        value={observation}
                        onFocus={() => {
                          if (rightPanelMode !== "none") setRightPanelMode("none");
                        }}
                        onChange={(e) => setObservation(e.target.value)}
                        placeholder={
                          l === "ar"
                            ? "ملاحظات سريرية..."
                            : l === "en"
                            ? "Clinical notes..."
                            : "Notes cliniques..."
                        }
                        className="w-full px-3.5 py-1.5 bg-amber-50/45 border border-amber-200 rounded-xl text-sm font-medium text-slate-900 placeholder:text-amber-700/50 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none transition-all resize-none"
                      />
                    </div>
                  </div>
              </div>
            </div>

            {/* Actions placées en bas à l'extrême droite */}
            <div
              className={`${
                compactHorizontal ? "px-2.5 py-2 gap-1.5" : "px-4 sm:px-5 py-2 gap-2.5"
              } bg-white border-t border-slate-200/80 flex flex-wrap items-center justify-between shrink-0`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {initialTreatment && onDeleteTreatment && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isSubmitting}
                    className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-600 font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer border border-rose-200"
                  >
                    <Trash2 size={15} />
                    <span>
                      {l === "ar"
                        ? "حذف الإجراء"
                        : l === "en"
                        ? "Delete procedure"
                        : "Supprimer l'acte"}
                    </span>
                  </button>
                )}
              </div>

              <div className={`flex items-center ${compactHorizontal ? "gap-1.5" : "gap-2.5"} ${isRtl ? "mr-auto" : "ml-auto"}`}>
                <button
                  type="button"
                  onClick={onClose}
                  className={`${
                    compactHorizontal ? "px-3 py-2 text-[11px]" : "px-4 py-2.5 text-xs"
                  } rounded-xl bg-white border border-slate-300 text-slate-700 font-bold uppercase tracking-wider hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 transition-all cursor-pointer`}
                >
                  {l === "ar" ? "إلغاء" : l === "en" ? "Cancel" : "Annuler"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`${
                    compactHorizontal ? "px-3.5 py-2 text-[11px] gap-1.5" : "px-5 py-2.5 text-xs gap-2"
                  } rounded-xl bg-[#0e7490] hover:bg-[#155e75] active:scale-95 text-white font-black uppercase tracking-wider flex items-center shadow-lg shadow-[#0e7490]/25 transition-all cursor-pointer disabled:opacity-50`}
                >
                  <Check size={16} />
                  <span>
                    {isSubmitting
                      ? l === "ar"
                        ? "جارٍ الحفظ..."
                        : l === "en"
                        ? "Saving..."
                        : "Enregistrement..."
                      : initialTreatment
                      ? l === "ar"
                        ? "حفظ التعديلات"
                        : l === "en"
                        ? "Save changes"
                        : "Enregistrer les modifications"
                      : l === "ar"
                      ? "حفظ الإجراء"
                      : l === "en"
                      ? "Save procedure"
                      : "Enregistrer l'acte"}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </motion.div>

        {/* Panneaux flottants latéraux des actes à droite du modal */}
        {showActsDropdownPanel &&
          actsSideLayout?.useSideColumns &&
          actsSideLayout.colCount === activeSideColumnCount && (() => {
          const toneStyles: Record<
            SidePanelTone,
            {
              header: string;
              cardIdle: string;
              cardActive: string;
              dot: string;
            }
          > = {
            rose: {
              header: "bg-rose-600 text-white border-rose-700",
              cardIdle:
                "bg-white text-slate-900 hover:bg-rose-600 hover:text-white",
              cardActive: "bg-rose-600 text-white ring-2 ring-rose-300",
              dot: "bg-rose-500",
            },
            teal: {
              header: "bg-teal-600 text-white border-teal-700",
              cardIdle:
                "bg-white text-slate-900 hover:bg-teal-600 hover:text-white",
              cardActive: "bg-teal-600 text-white ring-2 ring-teal-300",
              dot: "bg-teal-500",
            },
            emerald: {
              header: "bg-emerald-600 text-white border-emerald-700",
              cardIdle:
                "bg-white text-slate-900 hover:bg-emerald-600 hover:text-white",
              cardActive:
                "bg-emerald-600 text-white ring-2 ring-emerald-300",
              dot: "bg-emerald-500",
            },
            sky: {
              header: "bg-sky-600 text-white border-sky-700",
              cardIdle:
                "bg-white text-slate-900 hover:bg-sky-600 hover:text-white",
              cardActive: "bg-sky-600 text-white ring-2 ring-sky-300",
              dot: "bg-sky-500",
            },
            amber: {
              header: "bg-amber-500 text-white border-amber-600",
              cardIdle:
                "bg-white text-slate-900 hover:bg-amber-500 hover:text-white",
              cardActive: "bg-amber-500 text-white ring-2 ring-amber-200",
              dot: "bg-amber-500",
            },
            indigo: {
              header: "bg-indigo-600 text-white border-indigo-700",
              cardIdle:
                "bg-white text-slate-900 hover:bg-indigo-600 hover:text-white",
              cardActive: "bg-indigo-600 text-white ring-2 ring-indigo-300",
              dot: "bg-indigo-500",
            },
          };

          const isThreeCols = sideActsColumns.length >= 3;
          const getColDensity = (col: SideActsSection[]) => {
            if (selectedBox === "Soin dentaire") {
              const totalUnits = col.reduce(
                (sum, sec) =>
                  sum +
                  (sec.customCategory === "Couronne"
                    ? buildCouronneDisplayEntries(sec.acts, false).length
                    : sec.title === "Reconstruction complexe"
                    ? buildReconstructionDisplayEntries(sec.acts, false).length
                    : sec.acts.length) +
                  (sec.title ? 1 : 0),
                0
              );
              return { extraDense: false, dense: totalUnits >= 10 };
            }
            const totalUnits = col.reduce(
              (sum, sec) => sum + sec.acts.length + (sec.title ? 1 : 0),
              0
            );
            const extraDense = totalUnits >= 11;
            const dense =
              isImplantOnlyContext ||
              selectedBox === "Couronne" ||
              selectedBox === "Visite et urgence" ||
              selectedBox === "Chirurgie" ||
              extraDense ||
              col.some((sec) => sec.acts.length >= 8) ||
              totalUnits >= 9;
            return { extraDense, dense };
          };
          const renderSideActButton = (
            act: ClinicalAct,
            btnKey: string,
            st: { cardIdle: string; cardActive: string },
            colExtraDense = false,
            colDense = false
          ) => {
            const isAutreMateriauBtn =
              act.name.toLowerCase().trim() ===
              AUTRE_MATERIAU_ACT_NAME.toLowerCase();
            const coiffageKind = getCoiffageKind(act.name);
            const isSelected = isAutreMateriauBtn
              ? selectedActNames.some((n) => isCustomMaterialActName(n))
              : coiffageKind
              ? selectedActNames.some(
                  (n) => getCoiffageKind(n) === coiffageKind
                )
              : selectedActNames.some(
                  (n) => n.toLowerCase().trim() === act.name.toLowerCase().trim()
                );
            const actShapeIcon = renderActShapeIcon(
              act.name,
              colExtraDense ? "compact" : "dense"
            );
            const isTemporaryCuretageAct = isCuretagePansementActName(act.name);
            const isProvisionalCrownAct = isCouronneProvisoireActName(act.name);
            const normalizedActKey = (act.baseActName || act.name)
              .toLowerCase()
              .trim();
            const isObturationCompositeAct =
              normalizedActKey === "obturation composite";
            const isObturationCanalaireAct =
              normalizedActKey === "obturation canalaire";
            const cardToneClass = isTemporaryCuretageAct
              ? isSelected
                ? "bg-[#d9772c] text-white ring-2 ring-orange-200"
                : "bg-[#ee9d61] text-slate-950 hover:bg-[#e58b48]"
              : isProvisionalCrownAct
              ? isSelected
                ? "bg-[#eab308] text-slate-950 ring-2 ring-yellow-200"
                : "bg-[#fef08a] text-slate-950 hover:bg-[#fde047]"
              : isObturationCompositeAct
              ? isSelected
                ? st.cardActive
                : "bg-[#bed1fc] text-slate-900 hover:bg-[#bed1fc]"
              : isObturationCanalaireAct
              ? isSelected
                ? st.cardActive
                : "bg-[#f2b8b8] text-slate-900 hover:bg-[#f2b8b8]"
              : isAutreMateriauBtn
              ? isSelected
                ? "bg-teal-600 text-white ring-2 ring-teal-300"
                : "bg-white text-slate-900 hover:bg-teal-600 hover:text-white"
              : isSelected
              ? st.cardActive
              : st.cardIdle;
            return (
              <div key={btnKey} className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  data-side-act-btn="true"
                  onClick={() => {
                    playOptionClickSound();
                    isAutreMateriauBtn
                      ? handleClickAutreMateriauAct(act)
                      : coiffageKind
                      ? handleClickCoiffageAct(act, coiffageKind)
                      : handleSelectAct(act);
                  }}
                  className={`group w-full overflow-hidden ${
                    actShapeIcon
                      ? colExtraDense
                        ? "p-0 pr-2 items-stretch"
                        : "p-0 pr-3.5 items-stretch"
                      : colExtraDense
                      ? "px-2.5 py-1 items-center"
                      : colDense
                      ? "px-3.5 py-2 items-center"
                      : "px-4 py-2.5 items-center"
                  } ${
                    colExtraDense ? "gap-1.5" : "gap-2.5"
                  } rounded-xl border-0 text-left transition-all cursor-pointer flex justify-between shadow-lg active:scale-[0.98] shrink-0 ${cardToneClass}`}
                >
                  <div
                    className={`flex ${
                      actShapeIcon
                        ? colExtraDense
                          ? "items-stretch gap-2"
                          : "items-stretch gap-2.5"
                        : "items-center"
                    } min-w-0 flex-1`}
                  >
                    {actShapeIcon}
                    <div
                      className={`flex flex-col justify-center min-w-0 ${
                        actShapeIcon
                          ? colExtraDense
                            ? "py-1"
                            : colDense
                            ? "py-1.5"
                            : "py-2"
                          : ""
                      }`}
                    >
                      <span
                        className={`${
                          colExtraDense
                            ? "text-[11.5px] leading-tight"
                            : colDense
                            ? "text-[13px] leading-snug"
                            : isThreeCols
                            ? "text-[13px] sm:text-sm leading-snug"
                            : "text-sm sm:text-[15px] leading-snug"
                        } not-italic font-bold`}
                      >
                        {getClinicalActLabel(act.name, l)}
                      </span>
                      {isAutreMateriauBtn &&
                        isSelected &&
                        customMaterialName.trim() && (
                          <span className="text-[11px] font-semibold text-teal-100 leading-tight truncate">
                            {customMaterialName.trim()}
                          </span>
                        )}
                      {coiffageKind &&
                        isSelected &&
                        coiffageMaterials[coiffageKind].trim() && (
                          <span className="text-[11px] font-semibold text-emerald-100 leading-tight truncate">
                            {coiffageMaterials[coiffageKind].trim()}
                          </span>
                        )}
                    </div>
                  </div>
                  {isSelected && (
                    <span
                      className={`w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs ${
                        actShapeIcon ? "self-center" : ""
                      }`}
                    >
                      <Check size={12} className="stroke-[3]" />
                    </span>
                  )}
                </button>
                {isAutreMateriauBtn && isCustomMaterialInputOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-xl border-2 border-teal-500 p-2 shadow-xl flex items-center gap-1.5 animate-in fade-in slide-in-from-top-1 duration-150"
                  >
                    <input
                      ref={customMaterialInputRef}
                      type="text"
                      data-testid="custom-material-input"
                      value={customMaterialName}
                      onChange={(e) =>
                        handleCustomMaterialInputChange(e.target.value, act)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setIsCustomMaterialInputOpen(false);
                        }
                      }}
                      placeholder="Nom du matériau (ex : CVI, Biodentine...)"
                      className="flex-1 min-w-0 px-2 py-1.5 text-xs font-bold text-slate-900 placeholder:text-slate-400 bg-teal-50/40 rounded-lg border border-teal-200 focus:border-teal-600 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setIsCustomMaterialInputOpen(false)}
                      className="px-2 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-black cursor-pointer shrink-0"
                    >
                      OK
                    </button>
                  </div>
                )}
                {coiffageKind && openCoiffageInput === coiffageKind && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-xl border-2 border-emerald-500 p-2 shadow-xl flex items-center gap-1.5 animate-in fade-in slide-in-from-top-1 duration-150"
                  >
                    <input
                      ref={coiffageInputRef}
                      type="text"
                      data-testid={`coiffage-${coiffageKind}-input`}
                      value={coiffageMaterials[coiffageKind]}
                      onChange={(e) =>
                        handleCoiffageInputChange(
                          coiffageKind,
                          e.target.value,
                          act
                        )
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setOpenCoiffageInput(null);
                        }
                      }}
                      placeholder="Matériau (ex : MTA, Biodentine)"
                      className="flex-1 min-w-0 px-2 py-1.5 text-xs font-bold text-slate-900 placeholder:text-slate-400 bg-emerald-50/40 rounded-lg border border-emerald-200 focus:border-emerald-600 outline-none"
                    />
                    <button
                      type="button"
                      data-testid={`coiffage-${coiffageKind}-ok`}
                      onClick={() => setOpenCoiffageInput(null)}
                      className="px-2 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer shrink-0"
                    >
                      OK
                    </button>
                  </div>
                )}
              </div>
            );
          };

          const hasBottomPreviewOrTemp =
            liveToothPreviewData.items.length > 0 ||
            sideTemporaryCuretageActs.length > 0;
          const useIndependentColumnHeights =
            hasBottomPreviewOrTemp &&
            sideActsColumns.length >= 2 &&
            liveToothPreviewData.items.length <= 1;

          const getColumnMaxHeightPx = (colIdx: number): number | undefined => {
            if (!useIndependentColumnHeights) return undefined;
            if (colIdx === 0) {
              const col0Reserve =
                liveToothPreviewData.items.length > 0 ? 215 : 150;
              return Math.max(180, actsSideLayout.alignedHeight - col0Reserve);
            }
            if (colIdx === 1) {
              return sideTemporaryCuretageActs.length > 0
                ? Math.max(220, actsSideLayout.alignedHeight - 124)
                : actsSideLayout.maxHeight;
            }
            return actsSideLayout.maxHeight;
          };

          const renderSideColumn = (sections: SideActsSection[], colIdx: number) => {
            const { extraDense: colExtraDense, dense: colDense } =
              getColDensity(sections);
            const colMaxHeight = getColumnMaxHeightPx(colIdx);
            return (
              <div
                key={`side-acts-col-${colIdx}`}
                style={{
                  width: `${actsSideLayout.colWidth}px`,
                  ...(colMaxHeight ? { maxHeight: `${colMaxHeight}px` } : {}),
                }}
                className={`pointer-events-auto shrink-0 flex flex-col ${
                  colMaxHeight ? "overflow-y-auto no-scrollbar pb-2" : ""
                } ${
                  colExtraDense
                    ? "gap-2"
                    : colDense
                    ? "gap-2"
                    : "gap-2.5"
                } `}
              >
                {sections.map((section, secIdx) => {
                  const st = toneStyles[section.tone];
                  const headerToneClass = section.headerToneClass || st.header;
                  return (
                    <div
                      key={`side-acts-sec-${colIdx}-${secIdx}-${section.title}`}
                      className={`flex flex-col ${
                        secIdx > 0 && section.customCategory === "Couronne"
                          ? "mt-6"
                          : ""
                      } ${
                        colExtraDense
                          ? "gap-1"
                          : colDense
                          ? "gap-2"
                          : "gap-2.5"
                      }`}
                    >
                      {section.title && (
                        <div
                          data-side-col-header="true"
                          className={`${
                            colExtraDense
                              ? "px-2 py-1 text-[10.5px] xl:text-[11px] tracking-tight"
                              : colDense || isThreeCols
                              ? "px-3 py-2 text-[11px] sm:text-xs tracking-wide"
                              : "px-4 py-2 text-xs sm:text-sm tracking-wide"
                          } rounded-xl border-2 ${
                            selectedBox === "Soin dentaire" ? "border-dotted" : ""
                          } shadow-lg font-black uppercase text-center whitespace-nowrap overflow-hidden text-ellipsis shrink-0 ${headerToneClass}`}
                        >
                          {section.title}
                        </div>
                      )}
                      <div
                        className={`flex flex-col ${
                          colExtraDense
                            ? "gap-1"
                            : colDense
                            ? "gap-2"
                            : "gap-2.5"
                        }`}
                      >
                        {section.customCategory === "Couronne"
                          ? buildCouronneDisplayEntries(section.acts, false).map(
                              (entry, idx) => {
                                if (entry.kind === "act") {
                                  return renderSideActButton(
                                    entry.act,
                                    `side-${colIdx}-${secIdx}-${entry.act.category}-${entry.act.name}-${idx}`,
                                    st,
                                    colExtraDense,
                                    colDense
                                  );
                                }
                                const selectedDefinitiveCrown = entry.acts.find((a) =>
                                  selectedActNames.some(
                                    (n) =>
                                      n.toLowerCase().trim() ===
                                      a.name.toLowerCase().trim()
                                  )
                                );
                                const selectedCustomCrownRaw = selectedActNames.find(
                                  (n) => isCustomDefinitiveCrownActName(n)
                                );
                                const selectedCustomCrownLabel = selectedCustomCrownRaw
                                  ? extractCustomDefinitiveCrownLabel(
                                      selectedCustomCrownRaw
                                    )
                                  : "";
                                const hasAnyDefinitiveCrown =
                                  Boolean(selectedDefinitiveCrown) ||
                                  Boolean(selectedCustomCrownRaw);
                                const isActive =
                                  hasAnyDefinitiveCrown ||
                                  isDefinitiveCrownMenuOpen;
                                const crownIcon = renderActShapeIcon(
                                  selectedDefinitiveCrown?.name || "Couronne zircone",
                                  colExtraDense ? "compact" : "dense"
                                );
                                return (
                                  <div
                                    key={`side-definitive-crown-group-${colIdx}-${secIdx}`}
                                    className="flex flex-col gap-1.5 shrink-0"
                                  >
                                    <button
                                      ref={definitiveCrownBtnRef}
                                      type="button"
                                      data-side-act-btn="true"
                                      data-testid="definitive-crown-group-trigger"
                                      aria-expanded={isDefinitiveCrownMenuOpen}
                                      aria-haspopup="menu"
                                      onMouseEnter={openDefinitiveCrownMenuOnHover}
                                      onMouseLeave={scheduleCloseDefinitiveCrownMenu}
                                      onClick={() => {
                                        playOptionClickSound();
                                        clearDefinitiveCrownCloseTimer();
                                        clearOnlayOverlayCloseTimer();
                                        setIsOnlayOverlayMenuOpen(false);
                                        if (
                                          isDefinitiveCrownMenuOpen &&
                                          Date.now() -
                                            definitiveCrownHoverOpenedAtRef.current <
                                            350
                                        ) {
                                          return;
                                        }
                                        setIsDefinitiveCrownMenuOpen((prev) => !prev);
                                      }}
                                      className={`group w-full overflow-hidden ${
                                        crownIcon
                                          ? colExtraDense
                                            ? "p-0 pr-2 items-stretch"
                                            : "p-0 pr-3 items-stretch"
                                          : colExtraDense
                                          ? "px-2.5 py-1 items-center"
                                          : colDense
                                          ? "px-3.5 py-2 items-center"
                                          : "px-4 py-2.5 items-center"
                                      } ${
                                        colExtraDense ? "gap-1.5" : "gap-2"
                                      } rounded-xl border-0 text-left transition-all cursor-pointer flex justify-between shadow-lg active:scale-[0.98] shrink-0 ${
                                        isActive ? st.cardActive : st.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`flex ${
                                          crownIcon
                                            ? colExtraDense
                                              ? "items-stretch gap-2"
                                              : "items-stretch gap-2.5"
                                            : "items-center"
                                        } min-w-0 flex-1`}
                                      >
                                        {crownIcon}
                                        <div
                                          className={`flex flex-col justify-center min-w-0 ${
                                            crownIcon
                                              ? colExtraDense
                                                ? "py-1"
                                                : colDense
                                                ? "py-1.5"
                                                : "py-2"
                                              : ""
                                          }`}
                                        >
                                          <span
                                            className={`${
                                              colExtraDense
                                                ? "text-[11.5px] leading-tight"
                                                : colDense
                                                ? "text-[13px] leading-snug"
                                                : isThreeCols
                                                ? "text-[13px] sm:text-sm leading-snug"
                                                : "text-sm sm:text-[15px] leading-snug"
                                            } not-italic font-bold`}
                                          >
                                            {entry.label}
                                          </span>
                                          {selectedDefinitiveCrown ? (
                                            <span className="text-[11px] font-semibold text-indigo-100 leading-tight truncate">
                                              {getClinicalActLabel(
                                                selectedDefinitiveCrown.name,
                                                l
                                              )}
                                            </span>
                                          ) : selectedCustomCrownLabel ? (
                                            <span className="text-[11px] font-semibold text-indigo-100 leading-tight truncate">
                                              {selectedCustomCrownLabel}
                                            </span>
                                          ) : null}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1 self-center shrink-0">
                                        {hasAnyDefinitiveCrown && (
                                          <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-xs">
                                            <Check size={12} className="stroke-[3]" />
                                          </span>
                                        )}
                                        <ChevronLeft
                                          size={15}
                                          className={`transition-transform duration-150 ${
                                            isActive
                                              ? "text-white"
                                              : "text-slate-400 group-hover:text-white"
                                          } ${isDefinitiveCrownMenuOpen ? "-translate-x-0.5" : ""}`}
                                        />
                                      </div>
                                    </button>
                                  </div>
                                );
                              }
                            )
                          : section.title === "Reconstruction complexe"
                          ? buildReconstructionDisplayEntries(section.acts, false).map(
                              (entry, idx) => {
                                if (entry.kind === "act") {
                                  return renderSideActButton(
                                    entry.act,
                                    `side-${colIdx}-${secIdx}-${entry.act.category}-${entry.act.name}-${idx}`,
                                    st,
                                    colExtraDense,
                                    colDense
                                  );
                                }
                                const selectedOnlayOverlay = entry.acts.find((a) =>
                                  selectedActNames.some(
                                    (n) =>
                                      n.toLowerCase().trim() ===
                                      a.name.toLowerCase().trim()
                                  )
                                );
                                const isActive =
                                  Boolean(selectedOnlayOverlay) ||
                                  isOnlayOverlayMenuOpen;
                                const onlayOverlayIcon = renderActShapeIcon(
                                  selectedOnlayOverlay?.name || "Onlay",
                                  colExtraDense ? "compact" : "dense"
                                );
                                return (
                                  <div
                                    key={`side-onlay-overlay-group-${colIdx}-${secIdx}`}
                                    className="flex flex-col gap-1.5 shrink-0"
                                  >
                                    <button
                                      ref={onlayOverlayBtnRef}
                                      type="button"
                                      data-side-act-btn="true"
                                      data-testid="onlay-overlay-group-trigger"
                                      aria-expanded={isOnlayOverlayMenuOpen}
                                      aria-haspopup="menu"
                                      onMouseEnter={openOnlayOverlayMenuOnHover}
                                      onMouseLeave={scheduleCloseOnlayOverlayMenu}
                                      onClick={() => {
                                        playOptionClickSound();
                                        clearOnlayOverlayCloseTimer();
                                        clearDefinitiveCrownCloseTimer();
                                        setIsDefinitiveCrownMenuOpen(false);
                                        if (
                                          isOnlayOverlayMenuOpen &&
                                          Date.now() -
                                            onlayOverlayHoverOpenedAtRef.current <
                                            350
                                        ) {
                                          return;
                                        }
                                        setIsOnlayOverlayMenuOpen((prev) => !prev);
                                      }}
                                      className={`group w-full overflow-hidden ${
                                        onlayOverlayIcon
                                          ? colExtraDense
                                            ? "p-0 pr-2 items-stretch"
                                            : "p-0 pr-3 items-stretch"
                                          : colExtraDense
                                          ? "px-2.5 py-1 items-center"
                                          : colDense
                                          ? "px-3.5 py-2 items-center"
                                          : "px-4 py-2.5 items-center"
                                      } ${
                                        colExtraDense ? "gap-1.5" : "gap-2"
                                      } rounded-xl border-0 text-left transition-all cursor-pointer flex justify-between shadow-lg active:scale-[0.98] shrink-0 ${
                                        isActive ? st.cardActive : st.cardIdle
                                      }`}
                                    >
                                      <div
                                        className={`flex ${
                                          onlayOverlayIcon
                                            ? colExtraDense
                                              ? "items-stretch gap-2"
                                              : "items-stretch gap-2.5"
                                            : "items-center"
                                        } min-w-0 flex-1`}
                                      >
                                        {onlayOverlayIcon}
                                        <div
                                          className={`flex flex-col justify-center min-w-0 ${
                                            onlayOverlayIcon
                                              ? colExtraDense
                                                ? "py-1"
                                                : colDense
                                                ? "py-1.5"
                                                : "py-2"
                                              : ""
                                          }`}
                                        >
                                          <span
                                            className={`${
                                              colExtraDense
                                                ? "text-[11.5px] leading-tight"
                                                : colDense
                                                ? "text-[13px] leading-snug"
                                                : isThreeCols
                                                ? "text-[13px] sm:text-sm leading-snug"
                                                : "text-sm sm:text-[15px] leading-snug"
                                            } not-italic font-bold`}
                                          >
                                            {entry.label}
                                          </span>
                                          {selectedOnlayOverlay && (
                                            <span className="text-[11px] font-semibold text-indigo-100 leading-tight truncate">
                                              {getClinicalActLabel(
                                                selectedOnlayOverlay.name,
                                                l
                                              )}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-1 self-center shrink-0">
                                        {selectedOnlayOverlay && (
                                          <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-xs">
                                            <Check size={12} className="stroke-[3]" />
                                          </span>
                                        )}
                                        <ChevronLeft
                                          size={15}
                                          className={`transition-transform duration-150 ${
                                            isActive
                                              ? "text-white"
                                              : "text-slate-400 group-hover:text-white"
                                          } ${isOnlayOverlayMenuOpen ? "-translate-x-0.5" : ""}`}
                                        />
                                      </div>
                                    </button>
                                  </div>
                                );
                              }
                            )
                          : section.acts.map((act, idx) =>
                              renderSideActButton(
                                act,
                                `side-${colIdx}-${secIdx}-${act.category}-${act.name}-${idx}`,
                                st,
                                colExtraDense,
                                colDense
                              )
                            )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          };

          const bottomPreviewBlock = hasBottomPreviewOrTemp ? (
            <div
              className={`pointer-events-none flex items-end justify-start gap-3.5 shrink-0 ${
                useIndependentColumnHeights
                  ? "absolute bottom-0 left-0 z-10"
                  : ""
              }`}
            >
              {renderDesktopLiveToothPreview()}
              {sideTemporaryCuretageActs.length > 0 && (
                <div
                  data-testid="side-temporary-curetage-acts"
                  style={{ width: `${actsSideLayout.colWidth}px` }}
                  className="pointer-events-auto flex flex-col gap-2.5 shrink-0 animate-in fade-in zoom-in-95 duration-150"
                >
                  {sideTemporaryCuretageActs.map((act, idx) =>
                    renderSideActButton(
                      act,
                      `side-temp-curetage-${act.name}-${idx}`,
                      toneStyles.emerald
                    )
                  )}
                </div>
              )}
            </div>
          ) : null;

          const definitiveCrownGroupActs = sideActsColumns
            .flat()
            .filter((sec) => sec.customCategory === "Couronne")
            .flatMap((sec) =>
              buildCouronneDisplayEntries(sec.acts, false)
                .filter((e) => e.kind === "definitive_group")
                .flatMap((e) => e.acts)
            );
          const onlayOverlayGroupActs = sideActsColumns
            .flat()
            .filter((sec) => sec.title === "Reconstruction complexe")
            .flatMap((sec) =>
              buildReconstructionDisplayEntries(sec.acts, false)
                .filter((e) => e.kind === "onlay_overlay_group")
                .flatMap((e) => e.acts)
            );

          return (
          <div
            ref={sideActsRootRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: (embedded ? "absolute" : "fixed") as "absolute" | "fixed",
              top: `${actsSideLayout.top}px`,
              left: `${actsSideLayout.rightLeftEdge}px`,
              height: `${actsSideLayout.alignedHeight}px`,
              maxHeight: `${actsSideLayout.maxHeight}px`,
            }}
            className={`${embedded ? "z-20" : "z-[2560]"} ${
              useIndependentColumnHeights
                ? "pointer-events-none"
                : "flex flex-col items-start justify-between gap-3 pointer-events-none"
            }`}
          >
            <div
              className={`flex items-start ${isThreeCols ? "gap-3" : "gap-3.5"} ${
                useIndependentColumnHeights
                  ? "pointer-events-none"
                  : "flex-1 min-h-0 overflow-y-auto no-scrollbar pointer-events-none"
              }`}
            >
              {sideActsColumns.map((sections, colIdx) =>
                renderSideColumn(sections, colIdx)
              )}
            </div>
            {bottomPreviewBlock}

            {/* Menu flottant à gauche de "Pose couronne définitive" */}
            {isDefinitiveCrownMenuOpen && definitiveCrownGroupActs.length > 0 && (
              <div
                ref={definitiveCrownPopoverRef}
                role="menu"
                aria-label="Types de couronne définitive"
                data-testid="definitive-crown-dropdown"
                onMouseEnter={openDefinitiveCrownMenuOnHover}
                onMouseLeave={scheduleCloseDefinitiveCrownMenu}
                onClick={(e) => e.stopPropagation()}
                style={{
                  top: `${definitiveCrownMenuPos?.top ?? 0}px`,
                  left: `${definitiveCrownMenuPos?.left ?? 0}px`,
                  width: `${definitiveCrownMenuPos?.width ?? Math.max(220, actsSideLayout.colWidth + 12)}px`,
                  visibility: definitiveCrownMenuPos ? "visible" : "hidden",
                }}
                className="pointer-events-auto absolute z-40 bg-slate-800/95 backdrop-blur-md border-2 border-[#49c980] rounded-xl p-2 flex flex-col gap-1.5 shadow-2xl animate-in fade-in slide-in-from-right-1 duration-150"
              >
                <span
                  aria-hidden="true"
                  style={{ top: `${definitiveCrownMenuPos?.arrowTop ?? 24}px` }}
                  className="pointer-events-none absolute -right-[7px] -translate-y-1/2 w-3 h-3 rotate-45 bg-slate-800 border-t-2 border-r-2 border-[#49c980]"
                />
                {definitiveCrownGroupActs.map((crownAct, cIdx) => {
                  const isSelected = selectedActNames.some(
                    (n) =>
                      n.toLowerCase().trim() === crownAct.name.toLowerCase().trim()
                  );
                  const crownShapeIcon = renderActShapeIcon(crownAct.name, "dense");
                  return (
                    <button
                      key={`def-crown-option-${crownAct.name}-${cIdx}`}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playOptionClickSound();
                        clearDefinitiveCrownCloseTimer();
                        setCustomDefinitiveCrownName("");
                        handleSelectAct(crownAct);
                        setIsDefinitiveCrownMenuOpen(false);
                      }}
                      className={`group w-full overflow-hidden ${
                        crownShapeIcon
                          ? "p-0 pr-3 items-stretch"
                          : "px-3 py-2 items-center"
                      } gap-2 rounded-lg border-0 text-left transition-all cursor-pointer flex justify-between shadow-md active:scale-[0.98] shrink-0 ${
                        isSelected
                          ? "bg-indigo-600 text-white ring-2 ring-indigo-300"
                          : "bg-white text-slate-900 hover:bg-indigo-600 hover:text-white"
                      }`}
                    >
                      <div
                        className={`flex ${
                          crownShapeIcon ? "items-stretch gap-2.5" : "items-center"
                        } min-w-0 flex-1`}
                      >
                        {crownShapeIcon}
                        <span className="text-[13px] leading-snug py-1.5 font-bold flex items-center">
                          {getClinicalActLabel(crownAct.name, l)}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 self-center shadow-xs">
                          <Check size={12} className="stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
                <div className="pt-1 border-t border-slate-600/70">
                  <div className="bg-white rounded-lg border border-emerald-400/80 p-1.5 flex items-center gap-1.5 shadow-sm">
                    <input
                      ref={customDefinitiveCrownInputRef}
                      type="text"
                      data-testid="custom-definitive-crown-input"
                      value={customDefinitiveCrownName}
                      onChange={(e) =>
                        handleCustomDefinitiveCrownInputChange(e.target.value)
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setIsDefinitiveCrownMenuOpen(false);
                        }
                      }}
                      placeholder="Autre type de couronne..."
                      aria-label="Autre type de couronne"
                      className="flex-1 min-w-0 px-2 py-1 text-xs font-bold text-slate-900 placeholder:text-slate-400 bg-slate-50 rounded-md border border-slate-200 focus:border-emerald-500 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setIsDefinitiveCrownMenuOpen(false)}
                      className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer shrink-0"
                    >
                      OK
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Menu flottant à gauche de "Onlay / Overlay" */}
            {isOnlayOverlayMenuOpen && onlayOverlayGroupActs.length > 0 && (
              <div
                ref={onlayOverlayPopoverRef}
                role="menu"
                aria-label="Choix Onlay ou Overlay"
                data-testid="onlay-overlay-popover"
                onMouseEnter={openOnlayOverlayMenuOnHover}
                onMouseLeave={scheduleCloseOnlayOverlayMenu}
                onClick={(e) => e.stopPropagation()}
                style={{
                  top: `${onlayOverlayMenuPos?.top ?? 0}px`,
                  left: `${onlayOverlayMenuPos?.left ?? 0}px`,
                  width: `${onlayOverlayMenuPos?.width ?? Math.max(200, actsSideLayout.colWidth)}px`,
                  visibility: onlayOverlayMenuPos ? "visible" : "hidden",
                }}
                className="pointer-events-auto absolute z-40 bg-slate-800/95 backdrop-blur-md border-2 border-[#8f83db] rounded-xl p-2 flex flex-col gap-1.5 shadow-2xl animate-in fade-in slide-in-from-right-1 duration-150"
              >
                <span
                  aria-hidden="true"
                  style={{ top: `${onlayOverlayMenuPos?.arrowTop ?? 24}px` }}
                  className="pointer-events-none absolute -right-[7px] -translate-y-1/2 w-3 h-3 rotate-45 bg-slate-800 border-t-2 border-r-2 border-[#8f83db]"
                />
                {onlayOverlayGroupActs.map((optAct, oIdx) => {
                  const isSelected = selectedActNames.some(
                    (n) =>
                      n.toLowerCase().trim() === optAct.name.toLowerCase().trim()
                  );
                  const optShapeIcon = renderActShapeIcon(optAct.name, "dense");
                  return (
                    <button
                      key={`onlay-overlay-option-${optAct.name}-${oIdx}`}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        playOptionClickSound();
                        clearOnlayOverlayCloseTimer();
                        handleSelectAct(optAct);
                        setIsOnlayOverlayMenuOpen(false);
                      }}
                      className={`group w-full overflow-hidden ${
                        optShapeIcon
                          ? "p-0 pr-3 items-stretch"
                          : "px-3 py-2 items-center"
                      } gap-2 rounded-lg border-0 text-left transition-all cursor-pointer flex justify-between shadow-md active:scale-[0.98] shrink-0 ${
                        isSelected
                          ? "bg-indigo-600 text-white ring-2 ring-indigo-300"
                          : "bg-white text-slate-900 hover:bg-indigo-600 hover:text-white"
                      }`}
                    >
                      <div
                        className={`flex ${
                          optShapeIcon ? "items-stretch gap-2.5" : "items-center"
                        } min-w-0 flex-1`}
                      >
                        {optShapeIcon}
                        <span className="text-[13px] leading-snug py-1.5 font-bold flex items-center">
                          {getClinicalActLabel(optAct.name, l)}
                        </span>
                      </div>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 self-center shadow-xs">
                          <Check size={12} className="stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          );
        })()}

        {/* Panneaux flottants latéraux des motifs de consultation à droite du modal */}
        {rightPanelMode === "motifs" &&
          sideMotifsSplit.allMotifs.length > 0 &&
          actsSideLayout?.useSideColumns &&
          actsSideLayout.colCount === activeSideColumnCount && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: (embedded ? "absolute" : "fixed") as "absolute" | "fixed",
                top: `${actsSideLayout.top}px`,
                left: `${actsSideLayout.rightLeftEdge}px`,
              }}
              className={`${embedded ? "z-20" : "z-[2560]"} flex items-start gap-3.5 pointer-events-none`}
            >
              {(
                [
                  {
                    side: "left" as const,
                    motifs: sideMotifsSplit.leftMotifs,
                    title: sideMotifsSplit.leftTitle,
                    headerClass: "bg-[#1930a0] text-white border-[#0f2178]",
                    cardIdle:
                      "bg-white text-slate-900 hover:bg-[#1930a0] hover:text-white",
                    cardActive:
                      "bg-[#1930a0] text-white ring-2 ring-blue-300",
                    dot: "bg-[#1930a0]",
                  },
                  {
                    side: "right" as const,
                    motifs: sideMotifsSplit.rightMotifs,
                    title: sideMotifsSplit.rightTitle,
                    headerClass: "bg-indigo-600 text-white border-indigo-700",
                    cardIdle:
                      "bg-white text-slate-900 hover:bg-indigo-600 hover:text-white",
                    cardActive:
                      "bg-indigo-600 text-white ring-2 ring-indigo-300",
                    dot: "bg-indigo-500",
                  },
                ] as const
              ).map((col) => {
                if (col.motifs.length === 0) return null;
                return (
                  <div
                    key={`side-motifs-${col.side}`}
                    style={{
                      width: `${actsSideLayout.colWidth}px`,
                      maxHeight: `${
                        liveToothPreviewData.items.length > 0
                          ? Math.max(180, actsSideLayout.alignedHeight - 232)
                          : actsSideLayout.maxHeight
                      }px`,
                    }}
                    className="pointer-events-auto flex flex-col gap-3 overflow-y-auto no-scrollbar animate-in fade-in zoom-in-95 duration-150"
                  >
                    {col.title && (
                      <div
                        className={`px-5 py-3 text-sm sm:text-base rounded-2xl border-2 shadow-xl font-black uppercase tracking-wider text-center shrink-0 ${col.headerClass}`}
                      >
                        {col.title}
                      </div>
                    )}
                    <div className="flex flex-col gap-3">
                      {col.motifs.map((motifLabel, idx) => {
                        const isSelected =
                          motifConsultation.toLowerCase().trim() ===
                          motifLabel.toLowerCase().trim();
                        return (
                          <button
                            key={`side-motif-${col.side}-${motifLabel}-${idx}`}
                            type="button"
                            onClick={() => {
                              playOptionClickSound();
                              setMotifConsultation(motifLabel);
                              setIsMotifSearching(false);
                              setRightPanelMode("none");
                            }}
                            className={`group w-full px-6 py-4 sm:py-5 gap-3.5 rounded-2xl border-0 text-left transition-all cursor-pointer flex items-center justify-between shadow-xl active:scale-[0.98] shrink-0 ${
                              isSelected ? col.cardActive : col.cardIdle
                            }`}
                          >
                            <div className="flex items-center min-w-0">
                              <span className="text-base sm:text-xl font-normal leading-snug">
                                {motifLabel}
                              </span>
                            </div>
                            {isSelected && (
                              <span className="w-6 h-6 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs">
                                <Check size={14} className="stroke-[3]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        {/* Panneau flottant latéral des suggestions Prochain RDV à droite du modal */}
        {rightPanelMode === "prochainRdv" &&
          filteredProchainRdvOptions.length > 0 &&
          actsSideLayout?.useSideColumns && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: (embedded ? "absolute" : "fixed") as "absolute" | "fixed",
                top: `${actsSideLayout.top}px`,
                left: `${actsSideLayout.rightLeftEdge}px`,
              }}
              className={`${embedded ? "z-20" : "z-[2560]"} flex items-start gap-3.5 pointer-events-none`}
            >
              <div
                style={{
                  width: `${actsSideLayout.colWidth}px`,
                  maxHeight: `${
                    liveToothPreviewData.items.length > 0
                      ? Math.max(180, actsSideLayout.alignedHeight - 232)
                      : actsSideLayout.maxHeight
                  }px`,
                }}
                className="pointer-events-auto flex flex-col gap-3 overflow-y-auto no-scrollbar animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-5 py-3 text-sm sm:text-base rounded-2xl border-2 shadow-xl font-black uppercase tracking-wider text-center shrink-0 bg-[#1930a0] text-white border-[#0f2178]">
                  Prochain RDV
                </div>
                <div className="flex flex-col gap-2.5">
                  {filteredProchainRdvOptions.map((optLabel, idx) => {
                    const isSelected =
                      prochainRdv.toLowerCase().trim() ===
                      optLabel.toLowerCase().trim();
                    const actShapeIcon = renderActShapeIcon(optLabel, "sm");
                    return (
                      <button
                        key={`side-prochain-rdv-${optLabel}-${idx}`}
                        type="button"
                        onClick={() => {
                          playOptionClickSound();
                          setProchainRdv(optLabel);
                          setIsProchainRdvSearching(false);
                          setRightPanelMode("none");
                        }}
                        className={`group w-full px-5 py-3.5 gap-3 rounded-2xl border-0 text-left transition-all cursor-pointer flex items-center justify-between shadow-xl active:scale-[0.98] shrink-0 ${
                          isSelected
                            ? "bg-[#1930a0] text-white ring-2 ring-blue-300"
                            : "bg-white text-slate-900 hover:bg-[#1930a0] hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {actShapeIcon}
                          <span className="text-sm sm:text-base font-bold leading-snug truncate">
                            {getClinicalActLabel(optLabel, l)}
                          </span>
                        </div>
                        {isSelected && (
                          <span className="w-6 h-6 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs">
                            <Check size={14} className="stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

        {/* Aperçu permanent de la dent à droite du modal (même sans ouvrir Soin et couronne) */}
        {liveToothPreviewData.items.length > 0 &&
          actsSideLayout?.useSideColumns &&
          !showActsDropdownPanel && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: (embedded ? "absolute" : "fixed") as "absolute" | "fixed",
                top: `${actsSideLayout.top}px`,
                left: `${actsSideLayout.rightLeftEdge}px`,
                height: `${actsSideLayout.alignedHeight}px`,
                maxHeight: `${actsSideLayout.maxHeight}px`,
              }}
              className={`${embedded ? "z-20" : "z-[2560]"} pointer-events-none flex flex-col items-start justify-end`}
            >
              {renderDesktopLiveToothPreview()}
            </div>
          )}

        {/* Panneau flottant des tarifs à l'extérieur gauche du modal (cartes distinctes) */}
        {rightPanelMode === "prices" &&
          !isGeneralAct &&
          prixAPayerOptions.length > 0 &&
          priceDropdownPos?.useSideColumn && (
            <div
              ref={priceDropdownRef}
              data-price-dropdown="true"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: embedded ? "absolute" : "fixed",
                top: `${priceDropdownPos.top}px`,
                left: `${priceDropdownPos.left}px`,
                width: `${priceDropdownPos.width}px`,
                maxHeight: `${priceDropdownPos.maxHeight}px`,
              }}
              className={`${embedded ? "z-20" : "z-[2560]"} flex flex-col overflow-y-auto no-scrollbar p-1 rounded-xl bg-white border border-slate-200 shadow-[0_12px_30px_-6px_rgba(15,23,42,0.18)] ring-1 ring-slate-900/5 animate-in fade-in slide-in-from-top-1 duration-150`}
            >
              <div className="flex flex-col gap-0.5">
                {prixAPayerOptions.map((pVal, pIdx) => {
                  const isPriceChosen =
                    pVal === 0
                      ? isFreeSelected
                      : !isFreeSelected && price !== "" && Number(price) === pVal;
                  const isRemainingOption =
                    remainingBalanceForPriceOption > 0 &&
                    pIdx === prixAPayerOptions.length - 1 &&
                    pVal === remainingBalanceForPriceOption;
                  return (
                    <button
                      key={`side-price-${pVal}-${pIdx}`}
                      type="button"
                      onClick={() => handleSelectInPlacePrice(pVal)}
                      className={`w-full px-3 py-1.5 rounded-lg text-left transition-colors cursor-pointer flex items-center justify-between gap-2 active:scale-[0.98] shrink-0 ${
                        isPriceChosen
                          ? "bg-amber-500 text-white"
                          : "text-slate-700 hover:bg-amber-50 hover:text-amber-700"
                      }`}
                    >
                      <span className="font-mono text-xs font-bold leading-snug truncate">
                        {pVal === 0
                          ? l === "ar"
                            ? "مجاني"
                            : l === "en"
                            ? "Free"
                            : "Gratuit"
                          : `${pVal.toLocaleString("fr-FR")} ${currency}`}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isRemainingOption && (
                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded transition-colors ${
                              isPriceChosen
                                ? "bg-white/25 text-white"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {l === "ar" ? "الباقي" : l === "en" ? "Remaining" : "Reste"}
                          </span>
                        )}
                        {isPriceChosen && (
                          <Check size={13} className="stroke-[2.5] shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      );

  const subModalsNode = (
    <>
      {/* Fenêtre post-enregistrement pour choisir le statut de l'acte */}
      {postSaveTreatment && (
        <div
          key="soin-post-save-modal"
          className="fixed inset-0 z-[2580] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <motion.div
            dir={isRtl ? "rtl" : "ltr"}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
          >
            {/* En-tête */}
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#0e7490] to-[#155e75] text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={19} className="text-white" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-black uppercase tracking-wider truncate">
                    {l === "ar" ? "متابعة العلاج" : l === "en" ? "Procedure Status" : "Statut de l'acte"}
                  </h4>
                  <p className="text-[11px] text-cyan-100 font-semibold truncate">
                    {postSaveTreatment.toothNumber && postSaveTreatment.toothNumber.length > 0
                      ? `${
                          l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"
                        } ${postSaveTreatment.toothNumber.join(", ")} • ${getClinicalActLabel(postSaveTreatment.acte_realise, l)}`
                      : getClinicalActLabel(postSaveTreatment.acte_realise, l)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCloseAfterPostSave()}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer border border-white/20 shrink-0"
                title={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
              >
                <X size={16} />
              </button>
            </div>

            {/* Corps */}
            <div className="p-5 space-y-4 bg-slate-50/70">
              <p className="text-xs sm:text-sm font-semibold text-slate-600">
                L'acte a été enregistré. Veuillez choisir son statut :
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isSavingPostSave}
                  onClick={() => void handleConfirmPostSave("termine")}
                  className={`px-4 py-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${
                    postSaveStatus === "termine"
                      ? "bg-emerald-600 border-emerald-700 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400/50"
                      : "bg-emerald-600/95 hover:bg-emerald-600 border-emerald-700 text-white shadow-sm"
                  }`}
                >
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-white/20 text-white">
                    <CheckCircle2 size={18} />
                  </span>
                  <span className="text-xs sm:text-sm font-black leading-snug">
                    {l === "ar" ? "مكتمل" : l === "en" ? "Completed" : "Acte terminé"}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSavingPostSave}
                  onClick={() => void handleConfirmPostSave("pas_encore")}
                  className={`px-4 py-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${
                    postSaveStatus === "pas_encore"
                      ? "bg-amber-400 border-amber-600 text-slate-950 shadow-lg shadow-amber-400/40 ring-2 ring-amber-500/40"
                      : "bg-white hover:bg-amber-50 border-slate-200 hover:border-amber-400 text-slate-800 shadow-sm"
                  }`}
                >
                  <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    postSaveStatus === "pas_encore"
                      ? "bg-amber-600 text-white"
                      : "bg-amber-100 text-amber-700"
                  }`}>
                    <Clock size={18} />
                  </span>
                  <span className="text-xs sm:text-sm font-black leading-snug">
                    {l === "ar" ? "غير مكتمل" : l === "en" ? "Not finished" : "Acte non terminé"}
                  </span>
                </button>
              </div>
            </div>

            {/* Pied de page */}
            <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-end">
              <button
                type="button"
                disabled={isSavingPostSave}
                onClick={() => handleCloseAfterPostSave()}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                {l === "ar" ? "تخطي" : l === "en" ? "Skip" : "Passer"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal Pop-up dédié de l'Odontogramme (FDI) */}
      {isOdontogramOpen && isImplantToothPickerEnabled && (
        <div
          key="chirurgie-implant-odontogram-modal"
          data-testid="implant-odontogram-modal"
          className="fixed inset-0 z-[2550] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60"
        >
          <div
            className="fixed inset-0"
            onClick={() => setIsOdontogramOpen(false)}
          />
          <motion.div
            dir="ltr"
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-[600px] bg-white border-2 border-teal-500/60 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            {/* En-tête compact */}
            <div className="flex items-center justify-between px-4 py-3 bg-linear-to-r from-teal-600 to-blue-700 text-white shadow-sm shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0">
                  <LayoutGrid size={17} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-black tracking-wide uppercase truncate">
                    Odontogramme — Implant
                  </h3>
                  <p className="text-[11px] text-teal-100 font-medium truncate">
                    Sélectionnez la ou les dents à implanter
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOdontogramOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Fermer"
                aria-label="Fermer l'odontogramme"
              >
                <X size={17} />
              </button>
            </div>

            {/* Barre d'état sélection */}
            <div className="px-3.5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap shrink-0">
              {selectedTeethList.length > 0 ? (
                <div className="text-xs font-bold text-teal-900 bg-teal-50 px-3 py-1 rounded-xl border border-teal-200">
                  Dent(s) sélectionnée(s) :{" "}
                  <span className="font-mono font-black text-teal-950">
                    {selectedTeethList.join(", ")}
                  </span>
                </div>
              ) : (
                <div className="text-xs text-slate-500 font-medium">
                  Aucune dent sélectionnée
                </div>
              )}

              {selectedTeethList.length > 0 && (
                <button
                  type="button"
                  onClick={clearSelectedTeeth}
                  className="px-2.5 py-1 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-all cursor-pointer active:scale-95"
                >
                  Effacer ({selectedTeethList.length})
                </button>
              )}
            </div>

            {/* Grille anatomique compacte (Adulte FDI 11-48) */}
            <div className="p-3 sm:p-3.5 overflow-y-auto bg-slate-50/70">
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[504px] flex flex-col gap-2">
                  {/* Maxillaire (Haut) */}
                  <div className="flex flex-col gap-1.5 bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-2xs">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-1.5">
                      <span>Droite</span>
                      <span className="text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md font-extrabold border border-teal-200/70">
                        Maxillaire (Haut)
                      </span>
                      <span>Gauche</span>
                    </div>

                    <div className="flex items-center justify-center gap-1">
                      <div className="flex items-center gap-0.5">
                        {QUADRANT_1.map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          const isAbsent = patientToothStates?.[tooth] === "absent";
                          return (
                            <button
                              key={tooth}
                              type="button"
                              data-tooth={tooth}
                              aria-pressed={isSelected}
                              onClick={() => toggleTooth(tooth)}
                              title={`Dent ${tooth}`}
                              className={`relative w-[28px] sm:w-[30px] py-1 rounded-lg border flex flex-col items-center justify-between gap-0.5 transition-all cursor-pointer active:scale-95 ${
                                isSelected
                                  ? "bg-teal-50 border-teal-600 ring-2 ring-teal-500/35 text-teal-900 shadow-xs"
                                  : isAbsent
                                  ? "bg-slate-50/60 hover:bg-teal-50/60 border-dashed border-slate-300 hover:border-teal-400 text-slate-500"
                                  : "bg-slate-50/80 hover:bg-teal-50/60 border-slate-200 hover:border-teal-400 text-slate-700"
                              }`}
                            >
                              {isSelected && (
                                <span className="pointer-events-none absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-xs">
                                  <Check size={8} strokeWidth={3.5} />
                                </span>
                              )}
                              <span className="font-mono text-[10px] font-black leading-none">
                                {tooth}
                              </span>
                              <AnatomicalToothSvg
                                toothNum={tooth}
                                isSelected={isSelected}
                                isAbsent={isAbsent}
                                isImplant={isSelected || implantTeethSet.has(tooth)}
                                isCrownOnImplant={
                                  (isSelected && isCurrentActCrownOnImplant) ||
                                  crownOnImplantTeethSet.has(tooth)
                                }
                                tightViewBox={true}
                                className="w-5 h-7 sm:w-5 sm:h-8 pointer-events-none"
                              />
                            </button>
                          );
                        })}
                      </div>

                      <div className="w-0.5 h-11 bg-slate-300 mx-1 rounded-full shrink-0" />

                      <div className="flex items-center gap-0.5">
                        {QUADRANT_2.map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          const isAbsent = patientToothStates?.[tooth] === "absent";
                          return (
                            <button
                              key={tooth}
                              type="button"
                              data-tooth={tooth}
                              aria-pressed={isSelected}
                              onClick={() => toggleTooth(tooth)}
                              title={`Dent ${tooth}`}
                              className={`relative w-[28px] sm:w-[30px] py-1 rounded-lg border flex flex-col items-center justify-between gap-0.5 transition-all cursor-pointer active:scale-95 ${
                                isSelected
                                  ? "bg-teal-50 border-teal-600 ring-2 ring-teal-500/35 text-teal-900 shadow-xs"
                                  : isAbsent
                                  ? "bg-slate-50/60 hover:bg-teal-50/60 border-dashed border-slate-300 hover:border-teal-400 text-slate-500"
                                  : "bg-slate-50/80 hover:bg-teal-50/60 border-slate-200 hover:border-teal-400 text-slate-700"
                              }`}
                            >
                              {isSelected && (
                                <span className="pointer-events-none absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-xs">
                                  <Check size={8} strokeWidth={3.5} />
                                </span>
                              )}
                              <span className="font-mono text-[10px] font-black leading-none">
                                {tooth}
                              </span>
                              <AnatomicalToothSvg
                                toothNum={tooth}
                                isSelected={isSelected}
                                isAbsent={isAbsent}
                                isImplant={isSelected || implantTeethSet.has(tooth)}
                                isCrownOnImplant={
                                  (isSelected && isCurrentActCrownOnImplant) ||
                                  crownOnImplantTeethSet.has(tooth)
                                }
                                tightViewBox={true}
                                className="w-5 h-7 sm:w-5 sm:h-8 pointer-events-none"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Mandibule (Bas) */}
                  <div className="flex flex-col gap-1.5 bg-white p-2.5 rounded-2xl border border-slate-200/90 shadow-2xs">
                    <div className="flex items-center justify-center gap-1">
                      <div className="flex items-center gap-0.5">
                        {QUADRANT_4.map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          const isAbsent = patientToothStates?.[tooth] === "absent";
                          return (
                            <button
                              key={tooth}
                              type="button"
                              data-tooth={tooth}
                              aria-pressed={isSelected}
                              onClick={() => toggleTooth(tooth)}
                              title={`Dent ${tooth}`}
                              className={`relative w-[28px] sm:w-[30px] py-1 rounded-lg border flex flex-col items-center justify-between gap-0.5 transition-all cursor-pointer active:scale-95 ${
                                isSelected
                                  ? "bg-teal-50 border-teal-600 ring-2 ring-teal-500/35 text-teal-900 shadow-xs"
                                  : isAbsent
                                  ? "bg-slate-50/60 hover:bg-teal-50/60 border-dashed border-slate-300 hover:border-teal-400 text-slate-500"
                                  : "bg-slate-50/80 hover:bg-teal-50/60 border-slate-200 hover:border-teal-400 text-slate-700"
                              }`}
                            >
                              {isSelected && (
                                <span className="pointer-events-none absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-xs">
                                  <Check size={8} strokeWidth={3.5} />
                                </span>
                              )}
                              <AnatomicalToothSvg
                                toothNum={tooth}
                                isSelected={isSelected}
                                isAbsent={isAbsent}
                                isImplant={isSelected || implantTeethSet.has(tooth)}
                                isCrownOnImplant={
                                  (isSelected && isCurrentActCrownOnImplant) ||
                                  crownOnImplantTeethSet.has(tooth)
                                }
                                tightViewBox={true}
                                className="w-5 h-7 sm:w-5 sm:h-8 pointer-events-none"
                              />
                              <span className="font-mono text-[10px] font-black leading-none">
                                {tooth}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="w-0.5 h-11 bg-slate-300 mx-1 rounded-full shrink-0" />

                      <div className="flex items-center gap-0.5">
                        {QUADRANT_3.map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          const isAbsent = patientToothStates?.[tooth] === "absent";
                          return (
                            <button
                              key={tooth}
                              type="button"
                              data-tooth={tooth}
                              aria-pressed={isSelected}
                              onClick={() => toggleTooth(tooth)}
                              title={`Dent ${tooth}`}
                              className={`relative w-[28px] sm:w-[30px] py-1 rounded-lg border flex flex-col items-center justify-between gap-0.5 transition-all cursor-pointer active:scale-95 ${
                                isSelected
                                  ? "bg-teal-50 border-teal-600 ring-2 ring-teal-500/35 text-teal-900 shadow-xs"
                                  : isAbsent
                                  ? "bg-slate-50/60 hover:bg-teal-50/60 border-dashed border-slate-300 hover:border-teal-400 text-slate-500"
                                  : "bg-slate-50/80 hover:bg-teal-50/60 border-slate-200 hover:border-teal-400 text-slate-700"
                              }`}
                            >
                              {isSelected && (
                                <span className="pointer-events-none absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-teal-600 text-white flex items-center justify-center shadow-xs">
                                  <Check size={8} strokeWidth={3.5} />
                                </span>
                              )}
                              <AnatomicalToothSvg
                                toothNum={tooth}
                                isSelected={isSelected}
                                isAbsent={isAbsent}
                                isImplant={isSelected || implantTeethSet.has(tooth)}
                                isCrownOnImplant={
                                  (isSelected && isCurrentActCrownOnImplant) ||
                                  crownOnImplantTeethSet.has(tooth)
                                }
                                tightViewBox={true}
                                className="w-5 h-7 sm:w-5 sm:h-8 pointer-events-none"
                              />
                              <span className="font-mono text-[10px] font-black leading-none">
                                {tooth}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-1.5">
                      <span>Droite</span>
                      <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md font-extrabold border border-blue-200/70">
                        Mandibule (Bas)
                      </span>
                      <span>Gauche</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pied de popup */}
            <div className="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs text-slate-600 font-bold">
                {selectedTeethList.length === 1
                  ? "1 dent sélectionnée"
                  : selectedTeethList.length > 1
                  ? `${selectedTeethList.length} dents sélectionnées`
                  : "Sélectionnez une ou plusieurs dents"}
              </div>
              <button
                type="button"
                onClick={() => setIsOdontogramOpen(false)}
                className="px-5 py-2 bg-teal-600 hover:bg-teal-700 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md shadow-teal-600/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check size={15} />
                <span>Valider</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {isOdontogramOpen && !isImplantToothPickerEnabled && (
        <div
          key="chirurgie-odontogram-modal"
          data-testid="chirurgie-odontogram-modal"
          data-selection-mode={isSingleToothPickerMode ? "single" : "multi"}
          className="fixed inset-0 z-[2550] flex items-center justify-center p-3 sm:p-4 bg-slate-950/60"
        >
          <div
            className="fixed inset-0"
            onClick={() => setIsOdontogramOpen(false)}
          />
          <motion.div
            dir={isRtl ? "rtl" : "ltr"}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative z-10 w-full bg-white border-2 border-emerald-500/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] ${
              isSingleToothPickerMode ? "max-w-[780px]" : "max-w-2xl"
            }`}
          >
            {/* Header du popup */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-linear-to-r from-emerald-600 to-teal-700 text-white shadow-sm shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white shadow-xs shrink-0">
                  <LayoutGrid size={18} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black tracking-wide uppercase truncate">
                    {l === "ar"
                      ? "مخطط الأسنان (FDI)"
                      : l === "en"
                      ? "Dental Chart (FDI)"
                      : "Odontogramme Dentaire"}
                  </h3>
                  <p className="text-[11px] text-emerald-100 font-medium truncate">
                    {isSingleToothPickerMode
                      ? "Cliquez directement sur une dent pour la sélectionner"
                      : l === "ar"
                      ? "انقر على الأرقام لتحديد الأسنان المعنية"
                      : l === "en"
                      ? "Click the numbers to select the relevant teeth"
                      : "Cliquez sur les numéros pour sélectionner les dents concernées"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center p-1 bg-emerald-800/60 rounded-xl text-[11px] font-bold border border-emerald-400/30">
                  <button
                    type="button"
                    onClick={() => setDentitionType("permanent")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      dentitionType === "permanent"
                        ? "bg-white text-emerald-900 shadow-xs font-black"
                        : "text-emerald-100 hover:text-white"
                    }`}
                  >
                    {isSingleToothPickerMode
                      ? "Adulte"
                      : l === "ar"
                      ? "بالغين (11-48)"
                      : l === "en"
                      ? "Adults (11-48)"
                      : "Adultes (11-48)"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDentitionType("temporary")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      dentitionType === "temporary"
                        ? "bg-white text-emerald-900 shadow-xs font-black"
                        : "text-emerald-100 hover:text-white"
                    }`}
                  >
                    {isSingleToothPickerMode
                      ? "Lactéal"
                      : l === "ar"
                      ? "لبنية (51-85)"
                      : l === "en"
                      ? "Primary (51-85)"
                      : "Lactéales (51-85)"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOdontogramOpen(false)}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-600 hover:text-white text-white flex items-center justify-center transition-colors cursor-pointer"
                  title={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
                  aria-label="Fermer l'odontogramme"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Corps du popup */}
            {isSingleToothPickerMode ? (
              (() => {
                const renderAnatomicalTooth = (tooth: string, isUpper: boolean) => {
                  const isSelected = selectedTeethList.includes(tooth);
                  const tp = buildLiveToothPreviewProps({
                    toothNum: tooth,
                    patientId: patient?.id,
                    existingTreatments: treatments,
                    toothState: patientToothStates[tooth],
                    pendingActeText: "",
                  });
                  return (
                    <button
                      key={tooth}
                      type="button"
                      data-testid={`odontogram-tooth-${tooth}`}
                      data-anatomical-tooth="true"
                      aria-pressed={isSelected}
                      aria-label={`Choisir la dent ${tooth}`}
                      title={`Dent ${tooth}`}
                      onClick={() => toggleTooth(tooth)}
                      className={`group relative flex flex-col items-center justify-between gap-1 px-0.5 py-1.5 rounded-xl border transition-all cursor-pointer active:scale-95 ${
                        dentitionType === "permanent"
                          ? "w-[36px] sm:w-[40px]"
                          : "w-[50px] sm:w-[58px]"
                      } ${
                        isSelected
                          ? "bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/50 shadow-sm"
                          : tp.isAbsent
                          ? "bg-slate-50/40 border-transparent hover:border-emerald-300 hover:bg-emerald-50/50 opacity-70 hover:opacity-100"
                          : "bg-transparent border-transparent hover:border-emerald-400 hover:bg-emerald-50/60"
                      }`}
                    >
                      {isUpper && (
                        <span
                          className={`font-mono text-[10px] sm:text-[11px] font-black leading-none transition-colors ${
                            isSelected
                              ? "text-emerald-700"
                              : tp.isAbsent
                              ? "text-slate-400"
                              : "text-slate-600 group-hover:text-emerald-700"
                          }`}
                        >
                          {tooth}
                        </span>
                      )}
                      <AnatomicalToothSvg
                        toothNum={tooth}
                        isSelected={isSelected}
                        isCarie={tp.isCarie}
                        isAbsent={tp.isAbsent}
                        isDelabre={tp.isDelabre}
                        hasTreatments={tp.hasTreatments}
                        isImplant={tp.isImplant}
                        isCrownOnImplant={tp.isCrownOnImplant}
                        isProvisionalCrown={tp.isProvisionalCrown}
                        isPreparedCrown={tp.isPreparedCrown}
                        isExtracted={tp.isExtracted}
                        extractionType={tp.extractionType}
                        isRootTreated={tp.isRootTreated}
                        isCanalsMedicated={tp.isCanalsMedicated}
                        isCanalsPrepared={tp.isCanalsPrepared}
                        isPulpotec={tp.isPulpotec}
                        isTemporaryDressing={tp.isTemporaryDressing}
                        isOpenTooth={tp.isOpenTooth}
                        isAccessCavity={tp.isAccessCavity}
                        isDefinitiveFilled={tp.isDefinitiveFilled}
                        isAmalgamFilled={tp.isAmalgamFilled}
                        isCustomMaterialFilled={tp.isCustomMaterialFilled}
                        isComplexComposite={tp.isComplexComposite}
                        isOnlay={tp.isOnlay}
                        isOverlay={tp.isOverlay}
                        isTenonPost={tp.isTenonPost}
                        hasCoiffagePulpaire={tp.hasCoiffagePulpaire}
                        coiffageKind={tp.coiffageKind}
                        isInlayCore={tp.isInlayCore}
                        categoryKey={tp.categoryKey}
                        tightViewBox={true}
                        className={
                          dentitionType === "permanent"
                            ? "w-7 h-14 sm:w-8 sm:h-16 pointer-events-none"
                            : "w-9 h-14 sm:w-10 sm:h-16 pointer-events-none"
                        }
                      />
                      {!isUpper && (
                        <span
                          className={`font-mono text-[10px] sm:text-[11px] font-black leading-none transition-colors ${
                            isSelected
                              ? "text-emerald-700"
                              : tp.isAbsent
                              ? "text-slate-400"
                              : "text-slate-600 group-hover:text-emerald-700"
                          }`}
                        >
                          {tooth}
                        </span>
                      )}
                    </button>
                  );
                };

                return (
                  <div className="p-3 sm:p-4 overflow-y-auto bg-slate-50/80" dir="ltr">
                    <div className="overflow-x-auto pb-1">
                      <div className="min-w-[640px] flex flex-col gap-3">
                        {/* Arcade supérieure (Maxillaire) */}
                        <div className="bg-white px-3 py-3 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col gap-2">
                          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">
                            <span>Droite</span>
                            <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md font-extrabold border border-emerald-200/60">
                              Maxillaire (Haut)
                            </span>
                            <span>Gauche</span>
                          </div>

                          <div className="flex items-end justify-center gap-1.5">
                            <div className="flex items-end gap-0.5">
                              {(dentitionType === "permanent" ? QUADRANT_1 : QUADRANT_5).map(
                                (tooth) => renderAnatomicalTooth(tooth, true)
                              )}
                            </div>

                            <div className="w-0.5 self-stretch bg-slate-300 mx-1.5 rounded-full shrink-0" />

                            <div className="flex items-end gap-0.5">
                              {(dentitionType === "permanent" ? QUADRANT_2 : QUADRANT_6).map(
                                (tooth) => renderAnatomicalTooth(tooth, true)
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Arcade inférieure (Mandibule) */}
                        <div className="bg-white px-3 py-3 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col gap-2">
                          <div className="flex items-start justify-center gap-1.5">
                            <div className="flex items-start gap-0.5">
                              {(dentitionType === "permanent" ? QUADRANT_4 : QUADRANT_8).map(
                                (tooth) => renderAnatomicalTooth(tooth, false)
                              )}
                            </div>

                            <div className="w-0.5 self-stretch bg-slate-300 mx-1.5 rounded-full shrink-0" />

                            <div className="flex items-start gap-0.5">
                              {(dentitionType === "permanent" ? QUADRANT_3 : QUADRANT_7).map(
                                (tooth) => renderAnatomicalTooth(tooth, false)
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">
                            <span>Droite</span>
                            <span className="text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-md font-extrabold border border-teal-200/60">
                              Mandibule (Bas)
                            </span>
                            <span>Gauche</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <>
                <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 bg-slate-50/70">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs">
                    <div className="flex items-center gap-2 flex-wrap">
                      {dentitionType === "permanent" && (
                        <button
                          type="button"
                          onClick={selectWisdomTeeth}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                            ["18", "28", "38", "48"].every((t) =>
                              selectedTeethList.includes(t)
                            )
                              ? "bg-emerald-600 border-emerald-700 text-white shadow-xs font-black"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50/60"
                          }`}
                        >
                          <span>
                            {l === "ar"
                              ? "أضراس العقل (18, 28, 38, 48)"
                              : l === "en"
                              ? "Wisdom teeth (18, 28, 38, 48)"
                              : "Dents de sagesse (18, 28, 38, 48)"}
                          </span>
                        </button>
                      )}
                      {selectedTeethList.length > 0 && (
                        <button
                          type="button"
                          onClick={clearSelectedTeeth}
                          className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-all cursor-pointer active:scale-95"
                        >
                          {l === "ar"
                            ? `مسح الكل (${selectedTeethList.length})`
                            : l === "en"
                            ? `Clear all (${selectedTeethList.length})`
                            : `Effacer tout (${selectedTeethList.length})`}
                        </button>
                      )}
                    </div>

                    {selectedTeethList.length > 0 ? (
                      <div className="text-xs font-bold text-emerald-800 bg-emerald-100/90 px-3 py-1.5 rounded-xl border border-emerald-300">
                        {l === "ar"
                          ? "الأسنان المحددة: "
                          : l === "en"
                          ? "Selected teeth: "
                          : "Dent(s) sélectionnée(s) : "}
                        <span className="font-mono font-black text-emerald-950 text-sm">
                          {selectedTeethList.join(", ")}
                        </span>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400 italic">
                        {l === "ar"
                          ? "لم يتم تحديد أي سن"
                          : l === "en"
                          ? "No tooth selected"
                          : "Aucune dent sélectionnée"}
                      </div>
                    )}
                  </div>

                  <div className="overflow-x-auto pb-1">
                    <div className="min-w-[560px] flex flex-col gap-2.5 py-1" dir="ltr">
                      {/* Mâchoire Supérieure */}
                      <div className="flex flex-col gap-1.5 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs">
                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-2">
                          <span>{l === "ar" ? "الربع الأيمن" : l === "en" ? "Right Quadrant" : "Quadrant Droit"}</span>
                          <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md font-extrabold border border-emerald-200/60">
                            {l === "ar" ? "الفك العلوي" : l === "en" ? "Upper Jaw" : "Maxillaire (Haut)"}
                          </span>
                          <span>{l === "ar" ? "الربع الأيسر" : l === "en" ? "Left Quadrant" : "Quadrant Gauche"}</span>
                        </div>

                        <div className="flex items-center justify-center gap-1.5">
                          <div className="flex items-center gap-1">
                            {(dentitionType === "permanent" ? QUADRANT_1 : QUADRANT_5).map(
                              (tooth) => {
                                const isSelected = selectedTeethList.includes(tooth);
                                return (
                                  <button
                                    key={tooth}
                                    type="button"
                                    data-testid={`odontogram-tooth-${tooth}`}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleTooth(tooth)}
                                    className={`w-7 h-8 sm:w-8 sm:h-9 rounded-xl font-black font-mono text-xs flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                      isSelected
                                        ? "bg-emerald-600 border-emerald-700 text-white shadow-md ring-2 ring-emerald-300 font-extrabold scale-105"
                                        : "bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200 hover:border-emerald-400"
                                    }`}
                                    title={`${l === "ar" ? "السن رقم" : l === "en" ? "Tooth No." : "Dent n°"} ${tooth}`}
                                  >
                                    {tooth}
                                  </button>
                                );
                              }
                            )}
                          </div>

                          <div className="w-0.5 h-8 bg-slate-300 mx-2 rounded-full shrink-0" />

                          <div className="flex items-center gap-1">
                            {(dentitionType === "permanent" ? QUADRANT_2 : QUADRANT_6).map(
                              (tooth) => {
                                const isSelected = selectedTeethList.includes(tooth);
                                return (
                                  <button
                                    key={tooth}
                                    type="button"
                                    data-testid={`odontogram-tooth-${tooth}`}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleTooth(tooth)}
                                    className={`w-7 h-8 sm:w-8 sm:h-9 rounded-xl font-black font-mono text-xs flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                      isSelected
                                        ? "bg-emerald-600 border-emerald-700 text-white shadow-md ring-2 ring-emerald-300 font-extrabold scale-105"
                                        : "bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200 hover:border-emerald-400"
                                    }`}
                                    title={`${l === "ar" ? "السن رقم" : l === "en" ? "Tooth No." : "Dent n°"} ${tooth}`}
                                  >
                                    {tooth}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Mâchoire Inférieure */}
                      <div className="flex flex-col gap-1.5 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs">
                        <div className="flex items-center justify-center gap-1.5">
                          <div className="flex items-center gap-1">
                            {(dentitionType === "permanent" ? QUADRANT_4 : QUADRANT_8).map(
                              (tooth) => {
                                const isSelected = selectedTeethList.includes(tooth);
                                return (
                                  <button
                                    key={tooth}
                                    type="button"
                                    data-testid={`odontogram-tooth-${tooth}`}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleTooth(tooth)}
                                    className={`w-7 h-8 sm:w-8 sm:h-9 rounded-xl font-black font-mono text-xs flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                      isSelected
                                        ? "bg-emerald-600 border-emerald-700 text-white shadow-md ring-2 ring-emerald-300 font-extrabold scale-105"
                                        : "bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200 hover:border-emerald-400"
                                    }`}
                                    title={`${l === "ar" ? "السن رقم" : l === "en" ? "Tooth No." : "Dent n°"} ${tooth}`}
                                  >
                                    {tooth}
                                  </button>
                                );
                              }
                            )}
                          </div>

                          <div className="w-0.5 h-8 bg-slate-300 mx-2 rounded-full shrink-0" />

                          <div className="flex items-center gap-1">
                            {(dentitionType === "permanent" ? QUADRANT_3 : QUADRANT_7).map(
                              (tooth) => {
                                const isSelected = selectedTeethList.includes(tooth);
                                return (
                                  <button
                                    key={tooth}
                                    type="button"
                                    data-testid={`odontogram-tooth-${tooth}`}
                                    aria-pressed={isSelected}
                                    onClick={() => toggleTooth(tooth)}
                                    className={`w-7 h-8 sm:w-8 sm:h-9 rounded-xl font-black font-mono text-xs flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                      isSelected
                                        ? "bg-emerald-600 border-emerald-700 text-white shadow-md ring-2 ring-emerald-300 font-extrabold scale-105"
                                        : "bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200 hover:border-emerald-400"
                                    }`}
                                    title={`${l === "ar" ? "السن رقم" : l === "en" ? "Tooth No." : "Dent n°"} ${tooth}`}
                                  >
                                    {tooth}
                                  </button>
                                );
                              }
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 pt-0.5">
                          <span>{l === "ar" ? "الربع الأيمن" : l === "en" ? "Right Quadrant" : "Quadrant Droit"}</span>
                          <span className="text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-md font-extrabold border border-teal-200/60">
                            {l === "ar" ? "الفك السفلي" : l === "en" ? "Lower Jaw" : "Mandibule (Bas)"}
                          </span>
                          <span>{l === "ar" ? "الربع الأيسر" : l === "en" ? "Left Quadrant" : "Quadrant Gauche"}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 sm:p-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                  <div className="text-xs text-slate-600 font-bold">
                    {selectedTeethList.length > 0
                      ? l === "ar"
                        ? `تم تحديد ${selectedTeethList.length} سن`
                        : l === "en"
                        ? `${selectedTeethList.length} tooth(s) selected`
                        : `${selectedTeethList.length} dent(s) sélectionnée(s)`
                      : l === "ar"
                      ? "حدد سنًا واحدًا أو أكثر"
                      : l === "en"
                      ? "Select one or more teeth"
                      : "Sélectionnez une ou plusieurs dents"}
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOdontogramOpen(false)}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Check size={16} />
                    <span>
                      {l === "ar"
                        ? "تأكيد الاختيار"
                        : l === "en"
                        ? "Confirm selection"
                        : "Valider la sélection"}
                    </span>
                  </button>
                </div>
              </>
            )}
          </motion.div>
        </div>
      )}

      {/* Confirmation de suppression de l'acte */}
      {showDeleteConfirm && (
        <div
          key="chirurgie-delete-modal"
          className="fixed inset-0 z-[2600] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
        >
          <motion.div
            dir={isRtl ? "rtl" : "ltr"}
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.15 }}
            className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-100 text-center space-y-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 size={24} />
            </div>
            <div>
              <h4 className="text-base font-black text-slate-900">
                {l === "ar"
                  ? "هل تريد حذف هذا الإجراء؟"
                  : l === "en"
                  ? "Delete this procedure?"
                  : "Supprimer cet acte ?"}
              </h4>
              <p className="text-xs text-slate-500 mt-1">
                {l === "ar" ? (
                  <>
                    هل أنت متأكد من رغبتك في حذف{" "}
                    <span className="font-bold text-slate-700">
                      {getClinicalActLabel(acteRealise, l) || "هذا الإجراء"}
                    </span>
                    ؟ هذا الإجراء لا يمكن التراجع عنه.
                  </>
                ) : l === "en" ? (
                  <>
                    Are you sure you want to delete{" "}
                    <span className="font-bold text-slate-700">
                      {getClinicalActLabel(acteRealise, l) || "this procedure"}
                    </span>
                    ? This action cannot be undone.
                  </>
                ) : (
                  <>
                    Êtes-vous sûr de vouloir supprimer{" "}
                    <span className="font-bold text-slate-700">
                      {acteRealise || "cet acte"}
                    </span>{" "}
                    ? Cette action est irréversible.
                  </>
                )}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {l === "ar" ? "إلغاء" : l === "en" ? "Cancel" : "Annuler"}
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={confirmDeleteAct}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-500/20 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting
                  ? l === "ar"
                    ? "جارٍ الحذف..."
                    : l === "en"
                    ? "Deleting..."
                    : "Suppression..."
                  : l === "ar"
                  ? "حذف"
                  : l === "en"
                  ? "Delete"
                  : "Supprimer"}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Paramètres des actes (Urgence, Visite, Soin, Chirurgie) */}
      {isActsSettingsOpen && (
        <div
          key="chirurgie-acts-settings-modal"
          className="fixed inset-0 z-[2650] flex items-stretch justify-stretch p-0 bg-slate-950/70 backdrop-blur-xs"
          onClick={handleCloseActsSettings}
        >
          <motion.div
            dir={isRtl ? "rtl" : "ltr"}
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full h-full rounded-none shadow-2xl overflow-hidden flex flex-col"
          >
            {/* En-tête Paramètres */}
            <div className="px-5 sm:px-6 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="min-w-0">
                  <h4 className="text-sm sm:text-base font-black uppercase tracking-wider truncate">
                    {l === "ar"
                      ? "إعدادات الإجراءات"
                      : l === "en"
                      ? "Procedure Settings"
                      : "Paramètres des actes"}
                  </h4>
                  <p className="text-[11px] text-slate-300 font-medium truncate">
                    {l === "ar"
                      ? "تعديل إجراءات وتسعيرات الكشف والطوارئ والعلاج والقلع"
                      : l === "en"
                      ? "Edit procedures and rates for Visit & Emergency, Care, and Extraction"
                      : "Modifier les actes, tarifs et motifs de consultation"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseActsSettings}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
              >
                <X size={16} />
              </button>
            </div>

            {/* Onglets des catégories + Motif */}
            <div className="px-5 sm:px-6 pt-3.5 pb-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {FOUR_BOX_META.map((box) => {
                  const isActive = settingsTab === box.id;
                  return (
                    <button
                      key={`settings-tab-${box.id}`}
                      type="button"
                      onClick={() => setSettingsTab(box.id)}
                      className={`px-3 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-black transition-all cursor-pointer text-center ${
                        isActive ? box.cardActive : box.cardIdle
                      }`}
                    >
                      {getBoxLabel(box.id)}
                    </button>
                  );
                })}
                <button
                  key="settings-tab-Motif"
                  type="button"
                  onClick={() => setSettingsTab("Motif")}
                  className={`px-3 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-black transition-all cursor-pointer text-center ${
                    settingsTab === "Motif"
                      ? "bg-[#1930a0] border-[#0f2178] text-white shadow-lg shadow-blue-900/25 ring-2 ring-blue-400/40"
                      : "bg-white border-indigo-200 text-slate-800 hover:border-[#1930a0] hover:bg-indigo-50/60"
                  }`}
                >
                  Motif
                </button>
              </div>
            </div>

            {/* Contenu de l'onglet actif */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white">
              {(() => {
                if (settingsTab === "Motif") {
                  const renderMotifCol = (
                    group: MotifSubGroup,
                    title: string,
                    items: string[],
                    styles: {
                      container: string;
                      title: string;
                      badge: string;
                      empty: string;
                      toggleBtn: string;
                      toggleLabel: string;
                      addBorder: string;
                      addLabel: string;
                      addFocus: string;
                      addBtn: string;
                    }
                  ) => (
                    <div
                      dir={isRtl ? "rtl" : "ltr"}
                      className={`rounded-2xl border-2 p-3.5 sm:p-4 space-y-3 ${styles.container}`}
                    >
                      <div className="flex items-center justify-between gap-2 px-1">
                        <span className={`text-xs sm:text-sm font-black uppercase tracking-wider ${styles.title}`}>
                          {title}
                        </span>
                        <span className={`text-[11px] font-black bg-white border px-2.5 py-0.5 rounded-lg ${styles.badge}`}>
                          {items.length}
                        </span>
                      </div>
                      {items.length === 0 ? (
                        <div className={`py-6 text-center text-xs font-semibold bg-white/80 rounded-xl border border-dashed ${styles.empty}`}>
                          Aucun motif configuré.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {items.map((label, idx) => (
                            <div
                              key={`settings-motif-${group}-${idx}`}
                              className="p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center gap-2"
                            >
                              <input
                                type="text"
                                value={label}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const nextMotifsDraft = {
                                    ...motifsDraft,
                                    [group]: motifsDraft[group].map((item, i) =>
                                      i === idx ? val : item
                                    ),
                                  };
                                  setMotifsDraft(nextMotifsDraft);
                                  persistActsSettings(settingsDraft, nextMotifsDraft);
                                }}
                                placeholder="Libellé du motif..."
                                className="flex-1 min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:border-[#1930a0] outline-none transition-all"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const targetGroup: MotifSubGroup =
                                    group === "symptomes" ? "demandes" : "symptomes";
                                  const nextMotifsDraft = {
                                    ...motifsDraft,
                                    [group]: motifsDraft[group].filter((_, i) => i !== idx),
                                    [targetGroup]: [...motifsDraft[targetGroup], label],
                                  };
                                  setMotifsDraft(nextMotifsDraft);
                                  persistActsSettings(settingsDraft, nextMotifsDraft, true);
                                }}
                                className={`h-9 px-2.5 rounded-xl border text-[11px] font-black transition-colors cursor-pointer shrink-0 ${styles.toggleBtn}`}
                                title="Basculer entre Symptômes et Demandes & Suivi"
                              >
                                {styles.toggleLabel}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingActsSettingsConfirm({
                                    kind: "delete_motif",
                                    group,
                                    index: idx,
                                    label: label.trim() || "ce motif",
                                  })
                                }
                                className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                title="Supprimer ce motif"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className={`pt-3 mt-1 border-t ${styles.addBorder} space-y-2`}>
                        <label className={`block text-[11px] font-black uppercase tracking-wider ${styles.addLabel}`}>
                          Ajouter un nouveau motif
                        </label>
                        <div className="p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={newMotifInputs[group]}
                              onChange={(e) => {
                                const val = e.target.value;
                                setNewMotifInputs((prev) => ({
                                  ...prev,
                                  [group]: val,
                                }));
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleAddDraftMotif(group);
                                }
                              }}
                              placeholder="Nom du nouveau motif..."
                              className={`flex-1 min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 ${styles.addFocus} outline-none transition-all`}
                            />
                            <button
                              type="button"
                              onClick={() => handleAddDraftMotif(group)}
                              disabled={!newMotifInputs[group].trim()}
                              className={`h-9 px-3.5 rounded-xl ${styles.addBtn} disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0`}
                            >
                              <Plus size={14} />
                              <span>Ajouter</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );

                  return (
                    <div dir="ltr" className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-start">
                      {renderMotifCol(
                        "symptomes",
                        isGeneralAct ? "Symptômes & Soins" : "Symptômes",
                        motifsDraft.symptomes,
                        {
                          container: "border-blue-200 bg-[#bfc3e9]",
                          title: "text-[#1930a0]",
                          badge: "text-[#1930a0] border-blue-200",
                          empty: "text-blue-700/70 border-blue-200",
                          toggleBtn:
                            "bg-blue-50 border-blue-300 text-[#1930a0] hover:bg-blue-100",
                          toggleLabel: "Symptôme",
                          addBorder: "border-blue-200/80",
                          addLabel: "text-[#1930a0]",
                          addFocus: "focus:border-[#1930a0]",
                          addBtn: "bg-[#1930a0] hover:bg-[#0f2178]",
                        }
                      )}
                      {renderMotifCol(
                        "demandes",
                        "Demandes & Suivi",
                        motifsDraft.demandes,
                        {
                          container: "border-indigo-200 bg-[#8bb0fc]",
                          title: "text-indigo-800",
                          badge: "text-indigo-700 border-indigo-200",
                          empty: "text-indigo-700/70 border-indigo-200",
                          toggleBtn:
                            "bg-indigo-50 border-indigo-300 text-indigo-800 hover:bg-indigo-100",
                          toggleLabel: "Demande",
                          addBorder: "border-indigo-200/80",
                          addLabel: "text-indigo-700",
                          addFocus: "focus:border-indigo-600",
                          addBtn: "bg-indigo-600 hover:bg-indigo-700",
                        }
                      )}
                    </div>
                  );
                }

                const currentRows = settingsDraft[settingsTab] || [];

                const renderDraftRowCard = (
                  row: {
                    name: string;
                    priceInputs: string[];
                    soinGroup?: SoinSubGroup;
                    visiteUrgenceGroup?: VisiteUrgenceSubGroup;
                  },
                  idx: number
                ) => {
                  const rowGroup =
                    settingsTab === "Soin dentaire" ? resolveSoinGroup(row) : undefined;
                  const rowVisiteUrgenceGroup =
                    settingsTab === "Visite et urgence"
                      ? resolveVisiteUrgenceGroup(row)
                      : undefined;
                  const translatedRowLabel =
                    l !== "fr" ? getClinicalActLabel(row.name, l) : "";
                  const showTranslatedHint =
                    Boolean(translatedRowLabel) &&
                    translatedRowLabel.trim() !== row.name.trim();
                  const iconLockKey = resolveActIconAndLockKey(row);
                  const actShapeIcon = renderActShapeIcon(iconLockKey, "settings");
                  const isShapeLocked = Boolean(actShapeIcon);
                  const isDeleteLocked =
                    isShapeLocked || isProtectedQuickActName(iconLockKey);
                  return (
                    <div
                      key={`settings-row-${settingsTab}-${idx}`}
                      className={`rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden flex items-stretch ${
                        actShapeIcon ? "p-0" : "p-3"
                      }`}
                    >
                      {actShapeIcon}
                      <div className={`flex-1 min-w-0 space-y-2 ${actShapeIcon ? "p-3" : ""}`}>
                      {showTranslatedHint && (
                        <div className="text-xs font-extrabold text-slate-700 px-1">
                          {translatedRowLabel}
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            const nextDraft = {
                              ...settingsDraft,
                              [settingsTab]: settingsDraft[settingsTab].map((item, i) => {
                                if (i !== idx) return item;
                                const nextBaseActName =
                                  (item.baseActName || "").trim() ||
                                  (item.name.trim() &&
                                  (hasActOdontogramShapeIcon(item.name) ||
                                    isProtectedQuickActName(item.name))
                                    ? item.name.trim()
                                    : undefined);
                                return {
                                  ...item,
                                  name: val,
                                  ...(nextBaseActName ? { baseActName: nextBaseActName } : {}),
                                };
                              }),
                            };
                            setSettingsDraft(nextDraft);
                            persistActsSettings(nextDraft, motifsDraft);
                          }}
                          placeholder={
                            l === "ar"
                              ? "اسم الإجراء..."
                              : l === "en"
                              ? "Procedure name..."
                              : "Nom de l'acte..."
                          }
                          className="flex-1 min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 outline-none transition-all"
                        />
                        {settingsTab === "Soin dentaire" && rowGroup && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextGroup: SoinSubGroup =
                                rowGroup === "soin_definitif"
                                  ? "endodontie"
                                  : rowGroup === "endodontie"
                                  ? "reconstruction_complexe"
                                  : "soin_definitif";
                              const nextDraft = {
                                ...settingsDraft,
                                [settingsTab]: settingsDraft[settingsTab].map((item, i) =>
                                  i === idx ? { ...item, soinGroup: nextGroup } : item
                                ),
                              };
                              setSettingsDraft(nextDraft);
                              persistActsSettings(nextDraft, motifsDraft, true);
                            }}
                            className={`h-9 px-2.5 rounded-xl border text-[11px] font-black transition-colors cursor-pointer shrink-0 ${
                              rowGroup === "endodontie"
                                ? "bg-teal-50 border-teal-300 text-teal-800 hover:bg-teal-100"
                                : rowGroup === "reconstruction_complexe"
                                ? "bg-indigo-50 border-indigo-300 text-indigo-800 hover:bg-indigo-100"
                                : "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                            }`}
                            title={
                              l === "ar"
                                ? "التبديل بين أقسام علاج الأسنان"
                                : l === "en"
                                ? "Switch dental care group"
                                : "Basculer entre Soins définitifs, Endodontie et Reconstruction complexe"
                            }
                          >
                            {rowGroup === "endodontie"
                              ? l === "ar"
                                ? "علاج الجذور"
                                : l === "en"
                                ? "Endodontics"
                                : "Endodontie"
                              : rowGroup === "reconstruction_complexe"
                              ? "Reconstruction"
                              : l === "ar"
                              ? "علاج نهائي"
                              : l === "en"
                              ? "Restorative"
                              : "Soin définitif"}
                          </button>
                        )}
                        {settingsTab === "Visite et urgence" && rowVisiteUrgenceGroup && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextGroup: VisiteUrgenceSubGroup =
                                rowVisiteUrgenceGroup === "visite" ? "urgence" : "visite";
                              const nextDraft = {
                                ...settingsDraft,
                                [settingsTab]: settingsDraft[settingsTab].map((item, i) =>
                                  i === idx ? { ...item, visiteUrgenceGroup: nextGroup } : item
                                ),
                              };
                              setSettingsDraft(nextDraft);
                              persistActsSettings(nextDraft, motifsDraft, true);
                            }}
                            className={`h-9 px-2.5 rounded-xl border text-[11px] font-black transition-colors cursor-pointer shrink-0 ${
                              rowVisiteUrgenceGroup === "visite"
                                ? "bg-sky-50 border-sky-300 text-sky-800 hover:bg-sky-100"
                                : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                            }`}
                            title="Basculer entre Visite et Urgence"
                          >
                            {rowVisiteUrgenceGroup === "visite"
                              ? l === "ar"
                                ? "كشف"
                                : l === "en"
                                ? "Visit"
                                : "Visite"
                              : l === "ar"
                              ? "طوارئ"
                              : l === "en"
                              ? "Emergency"
                              : "Urgence"}
                          </button>
                        )}
                        {isDeleteLocked ? (
                          <span
                            className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center shrink-0"
                            title={
                              isShapeLocked
                                ? "Acte lié à l'odontogramme (non supprimable)"
                                : "Acte protégé (non supprimable)"
                            }
                            aria-label={
                              isShapeLocked
                                ? "Acte lié à l'odontogramme (non supprimable)"
                                : "Acte protégé (non supprimable)"
                            }
                          >
                            <Lock size={14} />
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingActsSettingsConfirm({
                                kind: "delete_act",
                                category: settingsTab as QuickBoxCategory,
                                index: idx,
                                label: row.name.trim() || "cet acte",
                              })
                            }
                            className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            title={
                              l === "ar"
                                ? "حذف هذا الإجراء"
                                : l === "en"
                                ? "Delete this procedure"
                                : "Supprimer cet acte"
                            }
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`text-[10px] font-black uppercase tracking-wider text-slate-400 ${isRtl ? "ml-1" : "mr-1"}`}>
                          {l === "ar"
                            ? `التسعيرات (${currency})`
                            : l === "en"
                            ? `Rates (${currency})`
                            : `Tarifs (${currency})`}
                        </span>
                        {row.priceInputs.map((pVal, pIdx) => (
                          <div
                            key={`settings-price-${settingsTab}-${idx}-${pIdx}`}
                            className="relative"
                          >
                            <input
                              type="text"
                              inputMode="numeric"
                              value={pVal}
                              onChange={(e) => {
                                const cleanDigits = e.target.value.replace(/\D/g, "");
                                const nextDraft = {
                                  ...settingsDraft,
                                  [settingsTab]: settingsDraft[settingsTab].map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          priceInputs: item.priceInputs.map((pv, pi) =>
                                            pi === pIdx ? cleanDigits : pv
                                          ),
                                        }
                                      : item
                                  ),
                                };
                                setSettingsDraft(nextDraft);
                                persistActsSettings(nextDraft, motifsDraft);
                              }}
                              placeholder="0"
                              className={`w-[78px] h-8 pl-2 ${
                                row.priceInputs.length > 1 ? "pr-5" : "pr-2"
                              } bg-white border border-slate-200 rounded-lg font-mono text-xs font-bold text-slate-800 text-center focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none transition-all`}
                            />
                            {row.priceInputs.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingActsSettingsConfirm({
                                    kind: "delete_price",
                                    category: settingsTab as QuickBoxCategory,
                                    rowIndex: idx,
                                    priceIndex: pIdx,
                                    label: `${pVal || "0"} ${currency}`,
                                  })
                                }
                                className="absolute right-1 top-1/2 -translate-y-1/2 w-4 h-4 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                                title={
                                  l === "ar"
                                    ? "حذف هذا السعر"
                                    : l === "en"
                                    ? "Delete this rate"
                                    : "Supprimer ce tarif"
                                }
                              >
                                <X size={11} />
                              </button>
                            )}
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsDraft((prev) => ({
                              ...prev,
                              [settingsTab]: prev[settingsTab].map((item, i) =>
                                i === idx
                                  ? { ...item, priceInputs: [...item.priceInputs, ""] }
                                  : item
                              ),
                            }));
                          }}
                          className="h-8 px-2.5 rounded-lg bg-white hover:bg-amber-50 border border-dashed border-slate-300 hover:border-amber-400 text-slate-500 hover:text-amber-700 text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
                          title={
                            l === "ar"
                              ? "إضافة تسعيرة"
                              : l === "en"
                              ? "Add a rate"
                              : "Ajouter un tarif"
                          }
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                      </div>
                    </div>
                  );
                };

                if (settingsTab === "Soin dentaire") {
                  const endoEntries = currentRows
                    .map((row, idx) => ({ row, idx }))
                    .filter(({ row }) => resolveSoinGroup(row) === "endodontie");
                  const defEntries = currentRows
                    .map((row, idx) => ({ row, idx }))
                    .filter(({ row }) => resolveSoinGroup(row) === "soin_definitif");
                  const reconEntries = currentRows
                    .map((row, idx) => ({ row, idx }))
                    .filter(({ row }) => resolveSoinGroup(row) === "reconstruction_complexe");

                  return (
                    <div dir="ltr" className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-start">
                      {/* Colonne gauche : Soins définitifs */}
                      <div dir={isRtl ? "rtl" : "ltr"} className="rounded-2xl border-2 border-emerald-200 bg-[#b6edd2] p-3.5 sm:p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-emerald-800">
                            {l === "ar"
                              ? "علاج نهائي"
                              : l === "en"
                              ? "Restorative Care"
                              : "Soins définitifs"}
                          </span>
                          <span className="text-[11px] font-black text-emerald-700 bg-white border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                            {defEntries.length}
                          </span>
                        </div>
                        {defEntries.length === 0 ? (
                          <div className="py-6 text-center text-xs font-semibold text-emerald-700/70 bg-white/80 rounded-xl border border-dashed border-emerald-200">
                            {l === "ar"
                              ? "لا يوجد علاج نهائي مهيأ."
                              : l === "en"
                              ? "No restorative care configured."
                              : "Aucun soin définitif configuré."}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {defEntries.map(({ row, idx }) => renderDraftRowCard(row, idx))}
                          </div>
                        )}
                      </div>

                      {/* Colonne centre : Endodontie */}
                      <div dir={isRtl ? "rtl" : "ltr"} className="rounded-2xl border-2 border-teal-200 bg-[#7fe9e1] p-3.5 sm:p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-teal-800">
                            {l === "ar" ? "علاج الجذور" : l === "en" ? "Endodontics" : "Endodontie"}
                          </span>
                          <span className="text-[11px] font-black text-teal-700 bg-white border border-teal-200 px-2.5 py-0.5 rounded-lg">
                            {endoEntries.length}
                          </span>
                        </div>
                        {endoEntries.length === 0 ? (
                          <div className="py-6 text-center text-xs font-semibold text-teal-700/70 bg-white/80 rounded-xl border border-dashed border-teal-200">
                            {l === "ar"
                              ? "لا يوجد إجراء لعلاج الجذور."
                              : l === "en"
                              ? "No endodontic procedure configured."
                              : "Aucun acte d'endodontie configuré."}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {endoEntries.map(({ row, idx }) => renderDraftRowCard(row, idx))}
                          </div>
                        )}
                      </div>

                      {/* Colonne droite : Reconstruction complexe */}
                      <div dir={isRtl ? "rtl" : "ltr"} className="rounded-2xl border-2 border-indigo-200 bg-indigo-100/90 p-3.5 sm:p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-indigo-800">
                            Reconstruction complexe
                          </span>
                          <span className="text-[11px] font-black text-indigo-700 bg-white border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                            {reconEntries.length}
                          </span>
                        </div>
                        {reconEntries.length === 0 ? (
                          <div className="py-6 text-center text-xs font-semibold text-indigo-700/70 bg-white/80 rounded-xl border border-dashed border-indigo-200">
                            Aucun acte de reconstruction complexe configuré.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {reconEntries.map(({ row, idx }) => renderDraftRowCard(row, idx))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                if (settingsTab === "Visite et urgence") {
                  const visiteEntries = currentRows
                    .map((row, idx) => ({ row, idx }))
                    .filter(({ row }) => resolveVisiteUrgenceGroup(row) === "visite");
                  const urgenceEntries = currentRows
                    .map((row, idx) => ({ row, idx }))
                    .filter(({ row }) => resolveVisiteUrgenceGroup(row) === "urgence");

                  return (
                    <div dir="ltr" className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-start">
                      {/* Colonne gauche : Visite */}
                      <div dir={isRtl ? "rtl" : "ltr"} className="rounded-2xl border-2 border-sky-200 bg-[#96c5ee] p-3.5 sm:p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-800">
                            {l === "ar" ? "كشف" : l === "en" ? "Visit" : "Visite"}
                          </span>
                          <span className="text-[11px] font-black text-sky-700 bg-white border border-sky-200 px-2.5 py-0.5 rounded-lg">
                            {visiteEntries.length}
                          </span>
                        </div>
                        {visiteEntries.length === 0 ? (
                          <div className="py-6 text-center text-xs font-semibold text-sky-700/70 bg-white/80 rounded-xl border border-dashed border-sky-200">
                            {l === "ar"
                              ? "لا يوجد إجراء للكشف."
                              : l === "en"
                              ? "No visit procedure configured."
                              : "Aucun acte de visite configuré."}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {visiteEntries.map(({ row, idx }) => renderDraftRowCard(row, idx))}
                          </div>
                        )}
                      </div>

                      {/* Colonne droite : Urgence */}
                      <div dir={isRtl ? "rtl" : "ltr"} className="rounded-2xl border-2 border-amber-200 bg-[#f1e86f] p-3.5 sm:p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-800">
                            {l === "ar" ? "طوارئ" : l === "en" ? "Emergency" : "Urgence"}
                          </span>
                          <span className="text-[11px] font-black text-amber-700 bg-white border border-amber-200 px-2.5 py-0.5 rounded-lg">
                            {urgenceEntries.length}
                          </span>
                        </div>
                        {urgenceEntries.length === 0 ? (
                          <div className="py-6 text-center text-xs font-semibold text-amber-700/70 bg-white/80 rounded-xl border border-dashed border-amber-200">
                            {l === "ar"
                              ? "لا يوجد إجراء للطوارئ."
                              : l === "en"
                              ? "No emergency procedure configured."
                              : "Aucun acte d'urgence configuré."}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {urgenceEntries.map(({ row, idx }) => renderDraftRowCard(row, idx))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                if (settingsTab === "Couronne") {
                  return (
                    <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-100/90 p-3.5 sm:p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-indigo-800">
                          Couronne
                        </span>
                        <span className="text-[11px] font-black text-indigo-700 bg-white border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                          {currentRows.length}
                        </span>
                      </div>
                      {currentRows.length === 0 ? (
                        <div className="py-6 text-center text-xs font-semibold text-indigo-700/70 bg-white/80 rounded-xl border border-dashed border-indigo-200">
                          Aucun acte configuré dans cette catégorie.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          {currentRows.map((row, idx) => renderDraftRowCard(row, idx))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div className="rounded-2xl border-2 border-rose-200 bg-[#e8b9c8] p-3.5 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-rose-800">
                        {getBoxLabel("Chirurgie")}
                      </span>
                      <span className="text-[11px] font-black text-rose-700 bg-white border border-rose-200 px-2.5 py-0.5 rounded-lg">
                        {currentRows.length}
                      </span>
                    </div>
                    {currentRows.length === 0 ? (
                      <div className="py-6 text-center text-xs font-semibold text-rose-700/70 bg-white/80 rounded-xl border border-dashed border-rose-200">
                        {l === "ar"
                          ? "لا يوجد أي إجراء مهيأ في هذه الفئة."
                          : l === "en"
                          ? "No procedures configured in this category."
                          : "Aucun acte configuré dans cette catégorie."}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {currentRows.map((row, idx) => renderDraftRowCard(row, idx))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Pied de page Paramètres */}
            <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setPendingActsSettingsConfirm({
                    kind: "reset_category",
                    tab: settingsTab,
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                title={
                  l === "ar"
                    ? "استعادة الإجراءات الافتراضية لهذه الفئة"
                    : l === "en"
                    ? "Restore default procedures for this category"
                    : "Rétablir les actes par défaut pour cette catégorie"
                }
              >
                <RotateCcw size={14} />
                <span>
                  {l === "ar"
                    ? "إعادة ضبط"
                    : l === "en"
                    ? "Reset"
                    : "Réinitialiser"}
                </span>
              </button>
            </div>
          </motion.div>

          <ConfirmDialog
            isOpen={Boolean(pendingActsSettingsConfirm)}
            title={
              pendingActsSettingsConfirm?.kind === "reset_category"
                ? "Confirmer la réinitialisation"
                : "Confirmer la suppression"
            }
            message={
              pendingActsSettingsConfirm?.kind === "delete_act"
                ? `Voulez-vous vraiment supprimer l'acte « ${pendingActsSettingsConfirm.label} » ?`
                : pendingActsSettingsConfirm?.kind === "delete_price"
                ? `Voulez-vous vraiment supprimer le tarif « ${pendingActsSettingsConfirm.label} » ?`
                : pendingActsSettingsConfirm?.kind === "delete_motif"
                ? `Voulez-vous vraiment supprimer le motif « ${pendingActsSettingsConfirm.label} » ?`
                : pendingActsSettingsConfirm?.kind === "reset_category"
                ? "Voulez-vous vraiment rétablir les valeurs par défaut pour cette catégorie ?"
                : ""
            }
            onConfirm={() => {
              if (!pendingActsSettingsConfirm) return;
              if (pendingActsSettingsConfirm.kind === "delete_act") {
                const targetRow =
                  settingsDraft[pendingActsSettingsConfirm.category]?.[
                    pendingActsSettingsConfirm.index
                  ];
                const targetKey = targetRow ? resolveActIconAndLockKey(targetRow) : "";
                if (
                  targetRow &&
                  (hasActOdontogramShapeIcon(targetKey) ||
                    isProtectedQuickActName(targetKey))
                ) {
                  setPendingActsSettingsConfirm(null);
                  return;
                }
                const nextDraft = {
                  ...settingsDraft,
                  [pendingActsSettingsConfirm.category]: settingsDraft[
                    pendingActsSettingsConfirm.category
                  ].filter((_, i) => i !== pendingActsSettingsConfirm.index),
                };
                setSettingsDraft(nextDraft);
                persistActsSettings(nextDraft, motifsDraft, true);
              } else if (pendingActsSettingsConfirm.kind === "delete_price") {
                const nextDraft = {
                  ...settingsDraft,
                  [pendingActsSettingsConfirm.category]: settingsDraft[
                    pendingActsSettingsConfirm.category
                  ].map((item, i) =>
                    i === pendingActsSettingsConfirm.rowIndex
                      ? {
                          ...item,
                          priceInputs: item.priceInputs.filter(
                            (_, pi) => pi !== pendingActsSettingsConfirm.priceIndex
                          ),
                        }
                      : item
                  ),
                };
                setSettingsDraft(nextDraft);
                persistActsSettings(nextDraft, motifsDraft, true);
              } else if (pendingActsSettingsConfirm.kind === "delete_motif") {
                const nextMotifsDraft = {
                  ...motifsDraft,
                  [pendingActsSettingsConfirm.group]: motifsDraft[
                    pendingActsSettingsConfirm.group
                  ].filter((_, i) => i !== pendingActsSettingsConfirm.index),
                };
                setMotifsDraft(nextMotifsDraft);
                persistActsSettings(settingsDraft, nextMotifsDraft, true);
              } else if (pendingActsSettingsConfirm.kind === "reset_category") {
                executeResetCategoryActs(pendingActsSettingsConfirm.tab);
              }
              setPendingActsSettingsConfirm(null);
            }}
            onCancel={() => setPendingActsSettingsConfirm(null)}
            type={pendingActsSettingsConfirm?.kind === "reset_category" ? "warning" : "danger"}
            lang="fr"
            zIndex={3000}
          />
        </div>
      )}
    </>
  );

  if (embedded) {
    return (
      <>
        <AnimatePresence>{mainModalNode}</AnimatePresence>
        {typeof document !== "undefined"
          ? createPortal(<AnimatePresence>{subModalsNode}</AnimatePresence>, document.body)
          : null}
      </>
    );
  }

  const modalContent = (
    <AnimatePresence>
      {mainModalNode}
      {subModalsNode}
    </AnimatePresence>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
};

export default AddChirurgieModal;
