import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  Layers,
  Smile,
  Sparkles,
  ClipboardList,
  Plus,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Check,
  Stethoscope,
  X,
  Loader2,
  RotateCw,
  Trash2,
  AlertTriangle,
  Settings,
} from "lucide-react";
import ProtheseActsSettingsModal from "./ProtheseActsSettingsModal";
import EsthetiqueActsSettingsModal from "./EsthetiqueActsSettingsModal";
import { ProtheseSubTypeKey } from "../../lib/protheseActsConfig";
import { EsthetiqueSubTypeKey } from "../../lib/esthetiqueActsConfig";
import { Patient, PatientPhoto, Treatment } from "../../types";
import {
  useCurrency,
  useSettings,
  APP_THEME_PALETTES,
  normalizeAppColorTheme,
} from "../../context/SettingsContext";
import { useAuth } from "../../context/AuthContext";
import { getOtherDoctorDisplayName } from "../../logic";
import {
  ProtheseTotaleArch,
  OdontogramSideCard,
  formatProtheseTotaleArchLabel,
  inferProtheseTotaleArch,
  isProtheseTotaleTreatment,
  isProthesePartielleTreatment,
} from "./ProtheseOdontogramSection";
import {
  ODONTOGRAM_DETAIL_MAIN_PADDING_CLASS,
  ODONTOGRAM_DETAIL_ROW_GAP_CLASS,
  ODONTOGRAM_RIGHT_COLUMN_CLASS,
  getSpecialtyBigLabelSizeClass,
} from "../../lib/odontogramRightColumnLayout";
import { IMPLANT_QUICK_ACTS } from "../../lib/implantActs";
import {
  PROTHESE_CIRCLE_ORDER,
  resolveInitialProtheseTab,
} from "../../lib/protheseCirclesState";
import {
  getSpecialtySectionActionLabel,
  shouldRenderSpecialtyTable,
} from "../../lib/specialtyTablesSort";
import {
  formatResteCellText,
  getSpecialtyTableColumnCount,
} from "../../lib/resteColumnHelper";

export type SpecialtyType =
  | "Parodontologie"
  | "Prothèse"
  | "Orthodontie"
  | "Esthétique"
  | "Autre acte général";

type SupportedLang = "fr" | "ar" | "en";

function normalizeLang(lang?: string): SupportedLang {
  if (lang === "ar" || lang === "en") return lang;
  return "fr";
}

function formatDisplayDate(d?: string, lang: SupportedLang = "fr"): string {
  if (!d) return "—";
  try {
    const parsed = new Date(d);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
  } catch (_) {}
  return d;
}

const PHOTO_ROTATIONS_STORAGE_KEY = "saned_photo_rotations_v1";

function normalizePhotoRotation(deg?: number): number {
  if (typeof deg !== "number" || !Number.isFinite(deg)) return 0;
  return ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
}

function loadSavedPhotoRotations(): Record<string, number> {
  try {
    const raw = localStorage.getItem(PHOTO_ROTATIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function savePhotoRotationLocal(id: string, rotation: number): void {
  try {
    const map = loadSavedPhotoRotations();
    map[id] = normalizePhotoRotation(rotation);
    localStorage.setItem(PHOTO_ROTATIONS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

function compressSpecialtyImage(dataUrl: string, maxWidth = 1920, quality = 0.75): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = dataUrl;
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      resolve(dataUrl);
    };
  });
}

interface LocalizedSpecialtyTexts {
  title: string;
  subtitle: string;
  actColumnHeader: string;
  defaultActName: string;
  totalLabel: string;
  emptyMessage: string;
  emptyButtonLabel: string;
}

const SPECIALTY_CONFIG: Record<
  SpecialtyType,
  {
    texts: Record<SupportedLang, LocalizedSpecialtyTexts>;
    showToothColumn: boolean;
    iconBgClass: string;
    buttonBgClass: string;
    dotBgClass: string;
    rowHoverClass: string;
    rowTextHoverClass: string;
    emptyBorderClass: string;
  }
> = {
  Parodontologie: {
    texts: {
      fr: {
        title: "Parodontologie",
        subtitle: "Détartrage, surfaçage radiculaire et suivi parodontal",
        actColumnHeader: "Acte de Parodontologie",
        defaultActName: "Détartrage et polissage",
        totalLabel: "Total Parodontologie :",
        emptyMessage: "Aucun traitement de parodontologie enregistré pour ce patient.",
        emptyButtonLabel: "Enregistrer un acte de parodontologie",
      },
      ar: {
        title: "أمراض اللثة",
        subtitle: "تنظيف الجير، كحت الجذور والمتابعة اللثوية",
        actColumnHeader: "إجراء اللثة",
        defaultActName: "تنظيف الجير والتلميع",
        totalLabel: "مجموع أمراض اللثة:",
        emptyMessage: "لا يوجد أي علاج لأمراض اللثة مسجل لهذا المريض.",
        emptyButtonLabel: "تسجيل إجراء أمراض اللثة",
      },
      en: {
        title: "Periodontics",
        subtitle: "Scaling, root planing and periodontal follow-up",
        actColumnHeader: "Periodontal Act",
        defaultActName: "Scaling and polishing",
        totalLabel: "Periodontics Total:",
        emptyMessage: "No periodontal treatment recorded for this patient.",
        emptyButtonLabel: "Record a periodontal act",
      },
    },
    showToothColumn: false,
    iconBgClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
    buttonBgClass: "bg-cyan-700 hover:bg-cyan-800",
    dotBgClass: "bg-cyan-600",
    rowHoverClass: "hover:bg-blue-100/70",
    rowTextHoverClass: "group-hover/row:text-blue-700",
    emptyBorderClass: "border-cyan-300",
  },
  Prothèse: {
    texts: {
      fr: {
        title: "Prothèse et implant",
        subtitle: "Couronnes, bridges, implants et prothèses amovibles",
        actColumnHeader: "Acte de Prothèse",
        defaultActName: "Couronne céramo-métallique",
        totalLabel: "Total Prothèse :",
        emptyMessage: "Aucun traitement de prothèse enregistré pour ce patient.",
        emptyButtonLabel: "Ajouter une prothèse",
      },
      ar: {
        title: "التركيبات السنية",
        subtitle: "التيجان، الجسور والتركيبات المتحركة",
        actColumnHeader: "إجراء التركيبة",
        defaultActName: "تاج خزفي معدني",
        totalLabel: "مجموع التركيبات:",
        emptyMessage: "لا يوجد أي علاج تركيبات مسجل لهذا المريض.",
        emptyButtonLabel: "تسجيل إجراء تركيبات",
      },
      en: {
        title: "Prosthodontics",
        subtitle: "Crowns, bridges and removable dentures",
        actColumnHeader: "Prosthetic Act",
        defaultActName: "PFM Crown",
        totalLabel: "Prosthodontics Total:",
        emptyMessage: "No prosthetic treatment recorded for this patient.",
        emptyButtonLabel: "Record a prosthetic act",
      },
    },
    showToothColumn: true,
    iconBgClass: "bg-blue-50 text-blue-700 border-blue-200",
    buttonBgClass: "bg-blue-700 hover:bg-blue-800",
    dotBgClass: "bg-blue-600",
    rowHoverClass: "hover:bg-blue-100/70",
    rowTextHoverClass: "group-hover/row:text-blue-700",
    emptyBorderClass: "border-blue-300",
  },
  Orthodontie: {
    texts: {
      fr: {
        title: "Orthodontie",
        subtitle: "Traitements ODF, appareillages et suivi orthodontique",
        actColumnHeader: "Acte d'Orthodontie",
        defaultActName: "Appareil multi-attaches (ODF)",
        totalLabel: "Total Orthodontie :",
        emptyMessage: "Aucun traitement d'orthodontie enregistré pour ce patient.",
        emptyButtonLabel: "Enregistrer un acte d'orthodontie",
      },
      ar: {
        title: "تقويم الأسنان",
        subtitle: "علاجات تقويم الأسنان، الأجهزة والمتابعة",
        actColumnHeader: "إجراء التقويم",
        defaultActName: "جهاز تقويم الأسنان",
        totalLabel: "مجموع تقويم الأسنان:",
        emptyMessage: "لا يوجد أي علاج تقويم أسنان مسجل لهذا المريض.",
        emptyButtonLabel: "تسجيل إجراء تقويم",
      },
      en: {
        title: "Orthodontics",
        subtitle: "Orthodontic treatments, appliances and follow-up",
        actColumnHeader: "Orthodontic Act",
        defaultActName: "Fixed orthodontic appliance",
        totalLabel: "Orthodontics Total:",
        emptyMessage: "No orthodontic treatment recorded for this patient.",
        emptyButtonLabel: "Record an orthodontic act",
      },
    },
    showToothColumn: false,
    iconBgClass: "bg-purple-50 text-purple-700 border-purple-200",
    buttonBgClass: "bg-purple-700 hover:bg-purple-800",
    dotBgClass: "bg-purple-600",
    rowHoverClass: "hover:bg-blue-100/70",
    rowTextHoverClass: "group-hover/row:text-blue-700",
    emptyBorderClass: "border-purple-300",
  },
  Esthétique: {
    texts: {
      fr: {
        title: "Esthétique",
        subtitle: "Éclaircissement, facettes et restaurations esthétiques",
        actColumnHeader: "Acte d'Esthétique",
        defaultActName: "Éclaircissement dentaire (Blanchiment)",
        totalLabel: "Total Esthétique :",
        emptyMessage: "Aucun traitement esthétique enregistré pour ce patient.",
        emptyButtonLabel: "Enregistrer un acte esthétique",
      },
      ar: {
        title: "تجميل الأسنان",
        subtitle: "التبييض، الفينير والترميمات التجميلية",
        actColumnHeader: "إجراء التجميل",
        defaultActName: "تبييض الأسنان",
        totalLabel: "مجموع التجميل:",
        emptyMessage: "لا يوجد أي علاج تجميلي مسجل لهذا المريض.",
        emptyButtonLabel: "تسجيل إجراء تجميلي",
      },
      en: {
        title: "Esthetics",
        subtitle: "Whitening, veneers and aesthetic restorations",
        actColumnHeader: "Esthetic Act",
        defaultActName: "Teeth whitening",
        totalLabel: "Esthetics Total:",
        emptyMessage: "No aesthetic treatment recorded for this patient.",
        emptyButtonLabel: "Record an aesthetic act",
      },
    },
    showToothColumn: true,
    iconBgClass: "bg-amber-50 text-amber-700 border-amber-200",
    buttonBgClass: "bg-amber-600 hover:bg-amber-700",
    dotBgClass: "bg-amber-500",
    rowHoverClass: "hover:bg-blue-100/70",
    rowTextHoverClass: "group-hover/row:text-blue-700",
    emptyBorderClass: "border-amber-300",
  },
  "Autre acte général": {
    texts: {
      fr: {
        title: "Acte général",
        subtitle: "Actes généraux, consultations, contrôles et soins divers",
        actColumnHeader: "Acte général",
        defaultActName: "Acte général",
        totalLabel: "Total Acte général :",
        emptyMessage: "Aucun acte général enregistré pour ce patient.",
        emptyButtonLabel: "Enregistrer un acte général",
      },
      ar: {
        title: "إجراء عام آخر",
        subtitle: "الإجراءات العامة، الاستشارات، المراقبة والعلاجات المتنوعة",
        actColumnHeader: "إجراء عام",
        defaultActName: "إجراء عام آخر",
        totalLabel: "مجموع الإجراءات العامة:",
        emptyMessage: "لا يوجد أي إجراء عام آخر مسجل لهذا المريض.",
        emptyButtonLabel: "تسجيل إجراء عام",
      },
      en: {
        title: "Other General Act",
        subtitle: "General procedures, consultations, check-ups and miscellaneous care",
        actColumnHeader: "General Act",
        defaultActName: "Other general act",
        totalLabel: "Other General Act Total:",
        emptyMessage: "No other general procedure recorded for this patient.",
        emptyButtonLabel: "Record a general act",
      },
    },
    showToothColumn: true,
    iconBgClass: "bg-teal-50 text-teal-700 border-teal-200",
    buttonBgClass: "bg-teal-700 hover:bg-teal-800",
    dotBgClass: "bg-teal-600",
    rowHoverClass: "hover:bg-blue-100/70",
    rowTextHoverClass: "group-hover/row:text-blue-700",
    emptyBorderClass: "border-teal-300",
  },
};

function renderSpecialtyIcon(specialty: SpecialtyType, size = 20) {
  switch (specialty) {
    case "Parodontologie":
      return <Activity size={size} />;
    case "Prothèse":
      return <Layers size={size} />;
    case "Orthodontie":
      return <Smile size={size} />;
    case "Esthétique":
      return <Sparkles size={size} />;
    case "Autre acte général":
      return <ClipboardList size={size} />;
  }
}

export type ProtheseSubType =
  | "Prothèse totale"
  | "Prothèse partielle"
  | "Bridge"
  | "Implant";

const PROTHESE_SUBTYPE_META: Record<
  ProtheseSubType,
  {
    title: ProtheseSubType;
    subtitle: string;
    emptyMessage: string;
    addButtonLabel: string;
    quickActs: string[];
    badgeClass: string;
    accentBorderClass: string;
  }
> = {
  "Prothèse totale": {
    title: "Prothèse totale",
    subtitle: "Prothèse amovible complète (PAC), empreintes, occlusion et rebasage",
    emptyMessage: "Aucune prothèse totale enregistrée pour ce patient.",
    addButtonLabel: "Ajouter une prothèse totale",
    quickActs: [
      "Prothèse amovible complète (PAC)",
      "Prothèse totale haut + bas",
      "Prothèse provisoire",
      "Réparation / Rebasage de prothèse",
    ],
    badgeClass: "bg-sky-700 text-white",
    accentBorderClass: "border-sky-300",
  },
  "Prothèse partielle": {
    title: "Prothèse partielle",
    subtitle: "Prothèse amovible partielle (PAP), stellite, résine, réparation et rebasage",
    emptyMessage: "Aucune prothèse partielle enregistrée pour ce patient.",
    addButtonLabel: "Ajouter une prothèse partielle",
    quickActs: [
      "Prothèse amovible partielle (PAP)",
      "Prothèse adjointe sur stellite",
      "Prothèse partielle en résine",
      "Prothèse provisoire partielle",
      "Réparation / Rebasage prothèse partielle",
    ],
    badgeClass: "bg-indigo-700 text-white",
    accentBorderClass: "border-indigo-300",
  },
  Bridge: {
    title: "Bridge",
    subtitle: "Bridge dentaire, couronne céramo-métallique, zircone et inlay-core",
    emptyMessage: "Aucun bridge enregistré pour ce patient.",
    addButtonLabel: "Ajouter un bridge",
    quickActs: [
      "Bridge dentaire",
      "Bridge céramo-métallique",
      "Bridge zircone",
      "Couronne céramo-métallique",
      "Couronne zircone",
      "Inlay-core / Faux moignon",
    ],
    badgeClass: "bg-violet-700 text-white",
    accentBorderClass: "border-violet-300",
  },
  Implant: {
    title: "Implant",
    subtitle: "Pose d'implant dentaire et couronne sur implant",
    emptyMessage: "Aucun implant enregistré pour ce patient.",
    addButtonLabel: "Ajouter un implant",
    quickActs: IMPLANT_QUICK_ACTS,
    badgeClass: "bg-teal-700 text-white",
    accentBorderClass: "border-teal-300",
  },
};

function classifyProtheseTreatment(t: Treatment): ProtheseSubType | null {
  const text = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
  if (text.includes("implant") || text.includes("زرع")) {
    return "Implant";
  }
  if (
    text.includes("totale") ||
    text.includes("total") ||
    text.includes("pac") ||
    text.includes("complète") ||
    text.includes("complete") ||
    text.includes("طقم كامل")
  ) {
    return "Prothèse totale";
  }
  if (
    text.includes("partielle") ||
    text.includes("partiel") ||
    text.includes("pap") ||
    text.includes("stellite") ||
    text.includes("adjointe") ||
    text.includes("amovible") ||
    text.includes("rebasage") ||
    text.includes("réparation de prothèse") ||
    text.includes("reparation de prothese")
  ) {
    return "Prothèse partielle";
  }
  if (
    text.includes("bridge") ||
    text.includes("couronne") ||
    text.includes("crown") ||
    text.includes("inlay-core") ||
    text.includes("faux moignon") ||
    text.includes("provisoire") ||
    text.includes("جسر")
  ) {
    return "Bridge";
  }
  if (text.includes("طقم")) {
    return "Prothèse partielle";
  }
  return null;
}

export type EsthetiqueSubType =
  | "Facette"
  | "Blanchiment"
  | "Composite esthétique"
  | "Bijou dentaire"
  | "Gingivoplastie";

const ESTHETIQUE_SIDE_CARDS: OdontogramSideCard<EsthetiqueSubType>[] = [
  {
    key: "Facette",
    title: "Facette",
    subtitle: "Céramique, E-max & composite",
    accentClass: "border-amber-200 hover:border-amber-400 hover:bg-amber-50/70",
    activeClass: "border-amber-500 bg-amber-50/90 ring-2 ring-amber-500/20",
    iconBgClass: "bg-amber-100 text-amber-700",
  },
  {
    key: "Blanchiment",
    title: "Blanchiment",
    subtitle: "Fauteuil, ambulatoire & interne",
    accentClass: "border-sky-200 hover:border-sky-400 hover:bg-sky-50/70",
    activeClass: "border-sky-500 bg-sky-50/90 ring-2 ring-sky-500/20",
    iconBgClass: "bg-sky-100 text-sky-700",
  },
  {
    key: "Composite esthétique",
    title: "Composite esthétique",
    subtitle: "Restauration antérieure & diastème",
    accentClass: "border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/70",
    activeClass: "border-emerald-500 bg-emerald-50/90 ring-2 ring-emerald-500/20",
    iconBgClass: "bg-emerald-100 text-emerald-700",
  },
  {
    key: "Bijou dentaire",
    title: "Bijou dentaire",
    subtitle: "Pose de strass & cristal dentaire",
    accentClass: "border-rose-200 hover:border-rose-400 hover:bg-rose-50/70",
    activeClass: "border-rose-500 bg-rose-50/90 ring-2 ring-rose-500/20",
    iconBgClass: "bg-rose-100 text-rose-700",
  },
  {
    key: "Gingivoplastie",
    title: "Gingivoplastie",
    subtitle: "Sourire gingival & dépigmentation",
    accentClass: "border-violet-200 hover:border-violet-400 hover:bg-violet-50/70",
    activeClass: "border-violet-500 bg-violet-50/90 ring-2 ring-violet-500/20",
    iconBgClass: "bg-violet-100 text-violet-700",
  },
];

const ESTHETIQUE_SUBTYPE_META: Record<
  EsthetiqueSubType,
  {
    title: EsthetiqueSubType;
    subtitle: string;
    emptyMessage: string;
    addButtonLabel: string;
  }
> = {
  Facette: {
    title: "Facette",
    subtitle: "Facettes céramique, E-max, composite, wax-up et collage",
    emptyMessage: "Aucune facette enregistrée pour ce patient.",
    addButtonLabel: "Ajouter une facette",
  },
  Blanchiment: {
    title: "Blanchiment",
    subtitle: "Éclaircissement au fauteuil, ambulatoire avec gouttières et interne",
    emptyMessage: "Aucun blanchiment enregistré pour ce patient.",
    addButtonLabel: "Ajouter un blanchiment",
  },
  "Composite esthétique": {
    title: "Composite esthétique",
    subtitle: "Restauration antérieure, fermeture de diastème et micro-abrasion",
    emptyMessage: "Aucun composite esthétique enregistré pour ce patient.",
    addButtonLabel: "Ajouter un composite esthétique",
  },
  "Bijou dentaire": {
    title: "Bijou dentaire",
    subtitle: "Pose ou dépose de strass et cristal dentaire",
    emptyMessage: "Aucun bijou dentaire enregistré pour ce patient.",
    addButtonLabel: "Ajouter un bijou dentaire",
  },
  Gingivoplastie: {
    title: "Gingivoplastie",
    subtitle: "Correction du sourire gingival, dépigmentation et remodelage",
    emptyMessage: "Aucune gingivoplastie enregistrée pour ce patient.",
    addButtonLabel: "Ajouter une gingivoplastie",
  },
};

function classifyEsthetiqueTreatment(t: Treatment): EsthetiqueSubType | null {
  const text = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
  if (
    text.includes("facette") ||
    text.includes("veneer") ||
    text.includes("lumineer") ||
    text.includes("e-max") ||
    text.includes("emax") ||
    text.includes("wax-up") ||
    text.includes("mock-up")
  ) {
    return "Facette";
  }
  if (
    text.includes("blanchiment") ||
    text.includes("éclaircissement") ||
    text.includes("eclaircissement") ||
    text.includes("whitening")
  ) {
    return "Blanchiment";
  }
  if (
    text.includes("bijou") ||
    text.includes("strass") ||
    text.includes("cristal")
  ) {
    return "Bijou dentaire";
  }
  if (
    text.includes("gingivoplastie") ||
    text.includes("gingiv") ||
    text.includes("dépigmentation") ||
    text.includes("depigmentation") ||
    text.includes("élongation coronaire") ||
    text.includes("elongation coronaire") ||
    text.includes("sourire gingival")
  ) {
    return "Gingivoplastie";
  }
  if (
    text.includes("composite") ||
    text.includes("diastème") ||
    text.includes("diasteme") ||
    text.includes("restauration esth") ||
    text.includes("stratification") ||
    text.includes("bonding") ||
    text.includes("micro-abrasion") ||
    text.includes("microabrasion") ||
    text.includes("infiltration") ||
    text.includes("icon") ||
    text.includes("remodelage") ||
    text.includes("polissage esth")
  ) {
    return "Composite esthétique";
  }
  return null;
}

interface PatientSpecialtyPanelProps {
  specialty: SpecialtyType;
  treatments: Treatment[];
  allTreatments?: Treatment[];
  patient?: Patient;
  storage?: {
    getPatientPhotos?: (patientId: string) => PatientPhoto[];
    savePhoto?: (photo: PatientPhoto) => Promise<any> | void;
    deletePhoto?: (photoId: string) => Promise<any> | void;
    [key: string]: any;
  };
  onUpdatePatient?: (updated: Patient) => void;
  onAddAct: (initialActe?: string, initialTeeth?: string, specialtySubType?: string) => void;
  onEditTreatment: (treatment: Treatment) => void;
  onClose?: () => void;
  patientName?: string;
  isExternalModalOpen?: boolean;
  initialProtheseTab?: string | null;
  initialProtheseTabSeq?: number;
  lang?: string;
}

export const PatientSpecialtyPanel: React.FC<PatientSpecialtyPanelProps> = ({
  specialty,
  treatments,
  allTreatments,
  patient,
  storage,
  onUpdatePatient,
  onAddAct,
  onEditTreatment,
  onClose,
  patientName,
  isExternalModalOpen = false,
  initialProtheseTab = null,
  initialProtheseTabSeq = 0,
  lang,
}) => {
  const l = normalizeLang(lang);
  const cfg = SPECIALTY_CONFIG[specialty];
  const texts = cfg.texts[l];
  const currency = useCurrency(l);
  const { receptionSettings } = useSettings();
  const resolvedColorTheme = normalizeAppColorTheme(
    receptionSettings?.interfaceConfig?.doctor?.appColorTheme
  );
  const appTheme = APP_THEME_PALETTES[resolvedColorTheme];
  const { currentDoctor, currentUser, loginRole, registeredDoctors } = useAuth();
  const isRtl = l === "ar";
  const isParodontologie = specialty === "Parodontologie";
  const isProthese = specialty === "Prothèse";
  const isEsthetique = specialty === "Esthétique";
  const hasStructuredSubCards = isProthese || isEsthetique;
  const hasSpecialtyPhotos = isParodontologie || isProthese || isEsthetique;

  const [patientPhotos, setPatientPhotos] = useState<PatientPhoto[]>(() => {
    if (hasSpecialtyPhotos && storage?.getPatientPhotos && patient?.id) {
      return storage.getPatientPhotos(String(patient.id));
    }
    return [];
  });
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);
  const [photoRotations, setPhotoRotations] = useState<Record<string, number>>(() =>
    loadSavedPhotoRotations()
  );
  const [lightboxPhotoIndex, setLightboxPhotoIndex] = useState<number>(-1);
  const [confirmDeletePhoto, setConfirmDeletePhoto] = useState<PatientPhoto | null>(null);
  const [isProtheseSettingsOpen, setIsProtheseSettingsOpen] = useState(false);
  const [isEsthetiqueSettingsOpen, setIsEsthetiqueSettingsOpen] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const getPhotoRotation = useCallback(
    (id?: string, explicitRotation?: number) => {
      if (id && Object.prototype.hasOwnProperty.call(photoRotations, id)) {
        return normalizePhotoRotation(photoRotations[id]);
      }
      return normalizePhotoRotation(explicitRotation);
    },
    [photoRotations]
  );

  useEffect(() => {
    let isMounted = true;
    if (!hasSpecialtyPhotos || !patient?.id) return;

    const loadPhotos = async () => {
      if (String(patient.id).startsWith("sim-")) return;
      try {
        const res = await fetch(`/api/photos?patientId=${patient.id}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted && Array.isArray(data)) {
            const fromStorage = storage?.getPatientPhotos
              ? storage.getPatientPhotos(String(patient.id)) || []
              : [];
            const seen = new Set<string>();
            const unique = [...data, ...fromStorage].filter((p: any) => {
              if (!p?.id || seen.has(p.id)) return false;
              seen.add(p.id);
              return true;
            });
            setPatientPhotos(unique);
          }
        }
      } catch {
        if (isMounted && storage?.getPatientPhotos) {
          const raw = storage.getPatientPhotos(String(patient.id)) || [];
          const seen = new Set<string>();
          const unique = raw.filter((p: any) => {
            if (!p?.id || seen.has(p.id)) return false;
            seen.add(p.id);
            return true;
          });
          setPatientPhotos(unique);
        }
      }
    };

    loadPhotos();

    if (storage?.getPatientPhotos) {
      const fromStorage = storage.getPatientPhotos(String(patient.id)) || [];
      if (String(patient.id).startsWith("sim-") || (fromStorage && fromStorage.length > 0)) {
        const seen = new Set<string>();
        const unique = fromStorage.filter((p: any) => {
          if (!p?.id || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
        setPatientPhotos(unique);
      }
    }

    return () => {
      isMounted = false;
    };
  }, [hasSpecialtyPhotos, patient?.id, storage]);

  const specialtyPhotos = useMemo(() => {
    if (!hasSpecialtyPhotos) return [];
    const seen = new Set<string>();
    return patientPhotos.filter((p) => {
      if (!p || !p.id || seen.has(p.id)) return false;
      seen.add(p.id);
      if (p.type === "xray") return false;
      const tagLower = (p.tag || "").toLowerCase();
      if (isParodontologie) return tagLower.includes("parodontologie");
      if (isProthese) return tagLower.includes("prothèse") || tagLower.includes("prothese");
      if (isEsthetique) return tagLower.includes("esthétique") || tagLower.includes("esthetique");
      return false;
    });
  }, [hasSpecialtyPhotos, isParodontologie, isProthese, isEsthetique, patientPhotos]);

  const activeLightboxPhoto =
    lightboxPhotoIndex >= 0 && lightboxPhotoIndex < specialtyPhotos.length
      ? specialtyPhotos[lightboxPhotoIndex]
      : null;

  const readFilesAsDataUrls = async (files: File[]): Promise<string[]> => {
    const urls = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => {
              resolve((ev.target?.result as string) || "");
            };
            reader.onerror = () => resolve("");
            reader.readAsDataURL(file);
          })
      )
    );
    return urls.filter(Boolean);
  };

  const pickImagesForChannel = async (
    title: string,
    fallbackRef: React.RefObject<HTMLInputElement | null>
  ): Promise<string[] | null> => {
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.pickMediaFiles) {
      try {
        const res = await electronAPI.pickMediaFiles({
          key: "photos",
          title,
          multiple: true,
        });
        if (!res?.error) {
          if (res?.canceled) return null;
          return Array.isArray(res?.dataUrls) ? res.dataUrls : [];
        }
      } catch (err) {
        console.warn("electronAPI.pickMediaFiles failed, falling back", err);
      }
    }

    const showOpenFilePicker = (window as any).showOpenFilePicker;
    if (typeof showOpenFilePicker === "function") {
      try {
        const handles = await showOpenFilePicker({
          id: "saned-clinical-photos",
          startIn: "pictures",
          multiple: true,
          types: [
            {
              description: "Images",
              accept: {
                "image/*": [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".tif", ".tiff", ".heic", ".heif"],
              },
            },
          ],
        });
        const files: File[] = await Promise.all(handles.map((h: any) => h.getFile()));
        return await readFilesAsDataUrls(files);
      } catch (err: any) {
        if (err?.name === "AbortError") {
          return null;
        }
      }
    }

    fallbackRef.current?.click();
    return null;
  };

  const specialtyPhotoTag = isProthese
    ? "Prothèse - Photo clinique"
    : isEsthetique
      ? "Esthétique - Photo clinique"
      : "Parodontologie - Photo clinique";

  const saveSpecialtyPhotos = async (validUrls: string[]) => {
    if (validUrls.length === 0 || !patient?.id) return;
    setIsUploadingPhoto(true);
    try {
      const createdPhotos: PatientPhoto[] = [];
      for (let i = 0; i < validUrls.length; i++) {
        const compressedUrl = await compressSpecialtyImage(validUrls[i]);
        const photoId = `photo-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 6)}`;
        const newPhoto: PatientPhoto = {
          id: photoId,
          patientId: String(patient.id),
          type: "general",
          tag: specialtyPhotoTag,
          date: new Date().toISOString(),
          url: compressedUrl,
        };

        if (storage?.savePhoto) {
          try {
            await storage.savePhoto(newPhoto);
          } catch (err) {
            console.warn("storage.savePhoto failed", err);
          }
        }
        createdPhotos.push(newPhoto);
      }

      try {
        await fetch("/api/photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(createdPhotos),
        });
      } catch (err) {
        console.warn("fetch /api/photos failed", err);
      }

      setPatientPhotos((prev) => {
        const seen = new Set<string>();
        const combined = [...createdPhotos, ...prev];
        return combined.filter((p) => {
          if (!p || !p.id || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });
    } catch (err) {
      console.error("Failed to upload specialty photo", err);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleDirectPhotoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0 || !patient?.id) return;
    const validUrls = await readFilesAsDataUrls(Array.from(files));
    await saveSpecialtyPhotos(validUrls);
  };

  const navigateLightbox = useCallback(
    (direction: "next" | "prev") => {
      if (specialtyPhotos.length <= 1 || lightboxPhotoIndex < 0) return;
      setLightboxPhotoIndex((prev) =>
        direction === "next"
          ? (prev + 1) % specialtyPhotos.length
          : (prev - 1 + specialtyPhotos.length) % specialtyPhotos.length
      );
    },
    [specialtyPhotos.length, lightboxPhotoIndex]
  );

  const handleRotateLightboxPhoto = () => {
    if (!activeLightboxPhoto) return;
    const currentRot = getPhotoRotation(activeLightboxPhoto.id, activeLightboxPhoto.rotation);
    const nextRot = normalizePhotoRotation(currentRot + 90);
    const targetId = activeLightboxPhoto.id;
    savePhotoRotationLocal(targetId, nextRot);
    setPhotoRotations((prev) => ({ ...prev, [targetId]: nextRot }));
    setPatientPhotos((prev) =>
      prev.map((p) => (p.id === targetId ? { ...p, rotation: nextRot } : p))
    );
    fetch(`/api/photos/${encodeURIComponent(targetId)}/rotation`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rotation: nextRot }),
    }).catch((err) => {
      console.warn("Failed to persist photo rotation", err);
    });
  };

  const handleDeletePhotoConfirmed = async () => {
    if (!confirmDeletePhoto) return;
    const targetId = confirmDeletePhoto.id;
    try {
      if (storage?.deletePhoto) {
        await storage.deletePhoto(targetId);
      } else {
        await fetch(`/api/photos/${encodeURIComponent(targetId)}`, { method: "DELETE" });
      }
      setPatientPhotos((prev) => prev.filter((p) => p.id !== targetId));
      if (activeLightboxPhoto && activeLightboxPhoto.id === targetId) {
        const remainingCount = specialtyPhotos.length - 1;
        if (remainingCount <= 0) {
          setLightboxPhotoIndex(-1);
        } else {
          setLightboxPhotoIndex((prev) => Math.min(Math.max(0, prev), remainingCount - 1));
        }
      }
    } catch (err) {
      console.error("Failed to delete specialty photo", err);
    } finally {
      setConfirmDeletePhoto(null);
    }
  };

  type ProtheseSectionKey = ProtheseSubType | "__unclassified_prothese__";
  type EsthetiqueSectionKey = EsthetiqueSubType | "__unclassified_esthetique__";

  const resolvedInitialProtheseTab: ProtheseSectionKey | null = isProthese
    ? resolveInitialProtheseTab(initialProtheseTab)
    : null;

  const [activeProtheseTab, setActiveProtheseTab] = useState<ProtheseSectionKey | null>(
    () => resolvedInitialProtheseTab
  );
  const [activeEsthetiqueTab, setActiveEsthetiqueTab] = useState<EsthetiqueSectionKey | null>(null);
  const lastProthesePatientIdRef = useRef<string | undefined>(
    patient?.id ? String(patient.id) : undefined
  );
  const lastAppliedInitialProtheseKeyRef = useRef<string | null>(
    resolvedInitialProtheseTab
      ? `${resolvedInitialProtheseTab}::${initialProtheseTabSeq}`
      : null
  );
  const lastEsthetiquePatientIdRef = useRef<string | undefined>(
    patient?.id ? String(patient.id) : undefined
  );
  const hasProtheseTotaleTreatments = useMemo(
    () => isProthese && treatments.some(isProtheseTotaleTreatment),
    [isProthese, treatments]
  );
  const hasProthesePartielleTreatments = useMemo(
    () => isProthese && treatments.some(isProthesePartielleTreatment),
    [isProthese, treatments]
  );
  const [selectedProtheseTeeth, setSelectedProtheseTeeth] = useState<string[]>([]);
  const [protheseTotaleArch, setProtheseTotaleArch] = useState<ProtheseTotaleArch | null>(
    () => (isProthese ? inferProtheseTotaleArch(patient, treatments) : null)
  );
  const [prothesePartielleArch, setProthesePartielleArch] =
    useState<ProtheseTotaleArch | null>(() => {
      if (!isProthese || !patient || !treatments.some(isProthesePartielleTreatment)) return null;
      const saved = (patient.toothStates as any)?.__prothesePartielleArch;
      return saved === "haut" || saved === "bas" || saved === "haut_bas" ? saved : null;
    });
  const [pendingArchModalType, setPendingArchModalType] = useState<
    "Prothèse totale" | "Prothèse partielle" | null
  >(null);
  const prevArchPatientIdRef = useRef<string | number | undefined>(patient?.id);
  const prevHasProtheseTotaleRef = useRef<boolean>(hasProtheseTotaleTreatments);
  const prevHasProthesePartielleRef = useRef<boolean>(hasProthesePartielleTreatments);

  useEffect(() => {
    if (!isProthese) return;
    const isPatientChanged = prevArchPatientIdRef.current !== patient?.id;
    prevArchPatientIdRef.current = patient?.id;

    if (isPatientChanged || hasProtheseTotaleTreatments) {
      setProtheseTotaleArch(inferProtheseTotaleArch(patient, treatments));
    } else if (prevHasProtheseTotaleRef.current) {
      setProtheseTotaleArch(null);
    }

    if (hasProthesePartielleTreatments) {
      const savedPartielle = (patient?.toothStates as any)?.__prothesePartielleArch;
      if (
        savedPartielle === "haut" ||
        savedPartielle === "bas" ||
        savedPartielle === "haut_bas"
      ) {
        setProthesePartielleArch(savedPartielle);
      } else if (savedPartielle === "none") {
        setProthesePartielleArch(null);
      }
    } else if (isPatientChanged || prevHasProthesePartielleRef.current) {
      setProthesePartielleArch(null);
    }

    prevHasProtheseTotaleRef.current = hasProtheseTotaleTreatments;
    prevHasProthesePartielleRef.current = hasProthesePartielleTreatments;
  }, [
    isProthese,
    patient,
    treatments,
    hasProtheseTotaleTreatments,
    hasProthesePartielleTreatments,
  ]);

  useEffect(() => {
    if (!isProthese) return;
    const currentId = patient?.id ? String(patient.id) : undefined;
    if (lastProthesePatientIdRef.current !== currentId) {
      lastProthesePatientIdRef.current = currentId;
      setActiveProtheseTab(resolvedInitialProtheseTab);
    }
  }, [isProthese, patient?.id, resolvedInitialProtheseTab]);

  useEffect(() => {
    if (!isProthese) return;
    if (!resolvedInitialProtheseTab) {
      lastAppliedInitialProtheseKeyRef.current = null;
      return;
    }
    const nextKey = `${resolvedInitialProtheseTab}::${initialProtheseTabSeq}`;
    if (lastAppliedInitialProtheseKeyRef.current === nextKey) return;
    lastAppliedInitialProtheseKeyRef.current = nextKey;
    setActiveProtheseTab(resolvedInitialProtheseTab);
  }, [isProthese, resolvedInitialProtheseTab, initialProtheseTabSeq]);

  useEffect(() => {
    if (!isEsthetique) return;
    const currentId = patient?.id ? String(patient.id) : undefined;
    if (lastEsthetiquePatientIdRef.current !== currentId) {
      lastEsthetiquePatientIdRef.current = currentId;
      setActiveEsthetiqueTab(null);
    }
  }, [isEsthetique, patient?.id]);

  const unclassifiedProtheseTreatments = isProthese
    ? treatments.filter((t) => classifyProtheseTreatment(t) === null)
    : [];

  const esthetiqueSectionOrder = useMemo(
    () => ESTHETIQUE_SIDE_CARDS.map((o) => o.key),
    []
  );

  const unclassifiedEsthetiqueTreatments = isEsthetique
    ? treatments.filter((t) => classifyEsthetiqueTreatment(t) === null)
    : [];

  const selectedProtheseTeethStr = selectedProtheseTeeth.join(", ");

  const handleToggleProtheseTooth = (toothNum: string) => {
    setSelectedProtheseTeeth((prev) =>
      prev.includes(toothNum)
        ? prev.filter((t) => t !== toothNum)
        : [...prev, toothNum].sort((a, b) => Number(a) - Number(b))
    );
  };

  const handleToggleEsthetiqueTitle = (label: EsthetiqueSectionKey) => {
    setActiveEsthetiqueTab((prev) => {
      const next = prev === label ? null : label;
      if (next && typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(`esthetique-table-${encodeURIComponent(next)}`);
          el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      }
      return next;
    });
  };

  const cellSideBorder = isRtl ? "border-l" : "border-r";

  useEffect(() => {
    if (!onClose && !pendingArchModalType && lightboxPhotoIndex < 0 && !confirmDeletePhoto) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isExternalModalOpen) {
        if (confirmDeletePhoto) {
          setConfirmDeletePhoto(null);
          return;
        }
        if (lightboxPhotoIndex >= 0) {
          setLightboxPhotoIndex(-1);
          return;
        }
        if (pendingArchModalType) {
          setPendingArchModalType(null);
          return;
        }
        onClose?.();
      } else if (lightboxPhotoIndex >= 0 && !confirmDeletePhoto) {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          navigateLightbox("next");
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          navigateLightbox("prev");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, isExternalModalOpen, pendingArchModalType, lightboxPhotoIndex, confirmDeletePhoto, navigateLightbox]);

  const persistPatientProtheseArchState = (
    key: "__protheseTotaleArch" | "__prothesePartielleArch",
    arch: ProtheseTotaleArch | null
  ) => {
    if (!patient?.id) return;
    let baseStates: Record<string, any> = {};
    if (
      patient.toothStates &&
      typeof patient.toothStates === "object" &&
      !Array.isArray(patient.toothStates)
    ) {
      baseStates = { ...patient.toothStates };
    } else if (typeof (patient as any).tooth_states === "string") {
      try {
        const parsed = JSON.parse((patient as any).tooth_states);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          baseStates = { ...parsed };
        }
      } catch {
        // ignore
      }
    } else if (
      (patient as any).tooth_states &&
      typeof (patient as any).tooth_states === "object"
    ) {
      baseStates = { ...(patient as any).tooth_states };
    }

    if (arch === null) {
      delete baseStates[key];
    } else {
      baseStates[key] = arch;
    }
    onUpdatePatient?.({ ...patient, toothStates: baseStates });

    fetch(`/api/patients/${patient.id}/tooth-states`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toothStates: baseStates }),
    }).catch((err) => {
      console.error(`Failed to save ${key} state:`, err);
    });
  };

  const handleSelectProtheseTotaleArch = (arch: ProtheseTotaleArch | null) => {
    setProtheseTotaleArch(arch);
    if (arch !== null) {
      setActiveProtheseTab("Prothèse totale");
    }
    if (hasProtheseTotaleTreatments || arch === null) {
      persistPatientProtheseArchState("__protheseTotaleArch", arch);
    }
  };

  const handleSelectProthesePartielleArch = (arch: ProtheseTotaleArch | null) => {
    setProthesePartielleArch(arch);
    if (arch !== null) {
      setActiveProtheseTab("Prothèse partielle");
    }
    if (hasProthesePartielleTreatments || arch === null) {
      persistPatientProtheseArchState("__prothesePartielleArch", arch);
    }
  };

  const handleToggleProtheseTitle = (label: ProtheseSectionKey) => {
    setActiveProtheseTab((prev) => {
      const next = prev === label ? null : label;
      if (next && typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          const el = document.getElementById(`prothese-table-${encodeURIComponent(next)}`);
          el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      }
      return next;
    });
  };

  const handleConfirmArchModal = (arch: ProtheseTotaleArch) => {
    if (!pendingArchModalType) return;
    const targetSection = pendingArchModalType;
    if (targetSection === "Prothèse totale") {
      handleSelectProtheseTotaleArch(arch);
    } else {
      handleSelectProthesePartielleArch(arch);
    }
    setActiveProtheseTab(targetSection);
    setPendingArchModalType(null);
  };

  const fullScreenOverlay = (
    <div
      dir="ltr"
      style={{ top: "var(--app-header-height, 74px)", backgroundColor: appTheme.pageBgHex }}
      className={`fixed inset-x-0 bottom-0 z-[90] flex flex-col overflow-hidden select-auto ${appTheme.pageBgClass} animate-in fade-in duration-150`}
    >
      {/* Barre supérieure fixe identique à la vue plein écran des soins */}
      <header
        className={`sticky top-0 z-30 w-full ${appTheme.odontogramDetailHeaderBg} border-b shadow-md ${
          isParodontologie
            ? "px-3 sm:px-4 md:px-4 py-2 md:py-2.5 flex items-center justify-start gap-2 sm:gap-3 md:gap-3 flex-wrap md:flex-nowrap"
            : "px-2.5 md:px-5 py-2 md:py-2.5 flex items-center justify-between gap-2 md:gap-3"
        } shrink-0`}
      >
        <div className="flex-1 min-w-0 flex items-center gap-2 md:gap-3 flex-wrap">
          {onClose && (
            <>
              <button
                type="button"
                onClick={onClose}
                className={`h-9 md:h-10 px-2.5 sm:px-3.5 rounded-xl ${appTheme.odontogramDetailBackBtn} text-white border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 group`}
                title={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
                aria-label={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
              >
                <ArrowLeft
                  size={16}
                  strokeWidth={2.5}
                  className="shrink-0 transition-transform group-hover:-translate-x-0.5"
                />
                <span>{l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}</span>
              </button>
              <div
                className="hidden sm:block h-7 w-[1px] bg-slate-400/40 rounded-full shrink-0"
                aria-hidden="true"
              />
            </>
          )}

          {(isProthese || isEsthetique) && (
            <button
              type="button"
              onClick={() => {
                if (isProthese) {
                  setIsProtheseSettingsOpen(true);
                } else {
                  setIsEsthetiqueSettingsOpen(true);
                }
              }}
              className={`h-9 md:h-10 px-3 sm:px-3.5 rounded-xl bg-white hover:bg-slate-50 ${appTheme.odontogramDetailText} border border-slate-200/90 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0`}
              title={
                isProthese
                  ? "Paramètres des actes — Prothèse & Implant"
                  : "Paramètres des actes — Esthétique"
              }
              aria-label={
                isProthese
                  ? "Paramètres des actes — Prothèse & Implant"
                  : "Paramètres des actes — Esthétique"
              }
            >
              <Settings size={16} strokeWidth={2.5} className="shrink-0" />
              <span className="hidden sm:inline">Paramètres</span>
            </button>
          )}

          {!hasStructuredSubCards && (
            <button
              type="button"
              onClick={() => onAddAct()}
              className={`h-9 md:h-10 px-4 rounded-xl bg-white hover:bg-slate-50 ${appTheme.odontogramDetailText} border border-slate-200/90 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0`}
            >
              <Plus
                size={16}
                strokeWidth={2.75}
                className={`shrink-0 ${appTheme.odontogramDetailPlus}`}
              />
              <span>
                {l === "ar"
                  ? "إضافة إجراء"
                  : l === "en"
                    ? "Add Act"
                    : "Ajouter un acte"}
              </span>
            </button>
          )}

          {isParodontologie && (
            <div className="flex items-center gap-1.5 min-[375px]:gap-2 sm:gap-3 shrink-0 md:ml-auto">
              <div
                className="md:hidden h-7 w-[1px] bg-slate-400/40 rounded-full shrink-0"
                aria-hidden="true"
              />
              <button
                type="button"
                data-control-button="true"
                disabled={isUploadingPhoto}
                onClick={async () => {
                  const urls = await pickImagesForChannel(
                    "Importer des photos cliniques",
                    photoFileInputRef
                  );
                  if (urls && urls.length > 0) {
                    await saveSpecialtyPhotos(urls);
                  }
                }}
                className="h-9 md:h-10 w-[88px] min-[375px]:w-[96px] md:w-[112px] lg:w-[134px] px-2 sm:px-2.5 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider border border-solid transition-all cursor-pointer shadow-md active:scale-95 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-[#ffffff] hover:bg-[#c2d4cb] text-[#158924]"
                title="Importer des photos cliniques"
              >
                {isUploadingPhoto ? (
                  <Loader2
                    size={15}
                    className={`animate-spin shrink-0 ${
                      specialtyPhotos.length > 0 ? "text-emerald-700" : "text-emerald-600"
                    }`}
                  />
                ) : (
                  <Plus
                    size={15}
                    strokeWidth={2.75}
                    className={`shrink-0 ${
                      specialtyPhotos.length > 0 ? "text-emerald-700" : "text-emerald-600"
                    }`}
                  />
                )}
                <span style={{ color: "#208724" }}>Photo</span>
              </button>
            </div>
          )}

          {hasStructuredSubCards && patientName && (
            <div className="hidden sm:block min-w-0 ml-auto">
              <p className={`text-sm font-black ${appTheme.odontogramDetailText} tracking-wide truncate`}>
                {patientName}
              </p>
            </div>
          )}
        </div>
      </header>

      {/* Contenu principal plein écran */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        <main
          style={{ backgroundColor: appTheme.pageBgHex }}
          className={`flex-1 overflow-y-auto overflow-x-hidden ${
            isParodontologie || hasStructuredSubCards
              ? ODONTOGRAM_DETAIL_MAIN_PADDING_CLASS
              : "p-3 sm:p-5 md:p-6"
          } ${appTheme.pageBgClass}`}
        >
          <div className="w-full max-w-full space-y-4 pb-8">

            {(() => {
              const renderTreatmentTableCard = (
                sectionTitle: string,
                sectionTreatments: Treatment[],
                protheseSubType?: ProtheseSubType,
                esthetiqueSubType?: EsthetiqueSubType,
                options?: {
                  tableId?: string;
                  onCloseSection?: () => void;
                  hideSideColumn?: boolean;
                  forceShowTable?: boolean;
                }
              ) => {
                const sectionTotalPrice = sectionTreatments.reduce(
                  (sum, t) => sum + Number(t.price ?? 0),
                  0
                );
                const sectionTotalPaid = sectionTreatments.reduce(
                  (sum, t) => sum + Number(t.paid ?? 0),
                  0
                );
                const sectionTotalRest = Math.max(0, sectionTotalPrice - sectionTotalPaid);
                const sectionShowTotalRow = sectionTreatments.length > 1 || sectionTotalRest > 0;
                const hasTreatments = shouldRenderSpecialtyTable(sectionTreatments.length);
                const showTable = hasTreatments || Boolean(options?.forceShowTable);
                const actionButtonLabel = getSpecialtySectionActionLabel(sectionTreatments.length);
                const subMeta = protheseSubType
                  ? PROTHESE_SUBTYPE_META[protheseSubType]
                  : esthetiqueSubType
                    ? ESTHETIQUE_SUBTYPE_META[esthetiqueSubType]
                    : null;
                const activeSubType = protheseSubType || esthetiqueSubType;
                const onCloseSection = options?.onCloseSection;

                const bigLabelColorClass =
                  protheseSubType === "Prothèse totale"
                    ? "text-sky-700"
                    : protheseSubType === "Prothèse partielle"
                      ? "text-indigo-700"
                      : protheseSubType === "Bridge"
                        ? "text-violet-700"
                        : protheseSubType === "Implant"
                          ? "text-teal-700"
                          : esthetiqueSubType === "Facette"
                            ? "text-amber-700"
                            : esthetiqueSubType === "Blanchiment"
                              ? "text-sky-700"
                              : esthetiqueSubType === "Composite esthétique"
                                ? "text-emerald-700"
                                : esthetiqueSubType === "Bijou dentaire"
                                  ? "text-rose-700"
                                  : esthetiqueSubType === "Gingivoplastie"
                                    ? "text-violet-700"
                                    : isEsthetique
                                      ? "text-amber-700"
                                      : appTheme.odontogramDetailText;

                const tableCardNode = (
                  <div
                    key={hasStructuredSubCards ? undefined : activeSubType || sectionTitle}
                    id={
                      options?.tableId
                        ? options.tableId
                        : protheseSubType
                          ? `prothese-table-${encodeURIComponent(protheseSubType)}`
                          : esthetiqueSubType
                            ? `esthetique-table-${encodeURIComponent(esthetiqueSubType)}`
                            : undefined
                    }
                    data-specialty-empty-card={hasTreatments ? undefined : "true"}
                    dir={isRtl ? "rtl" : "ltr"}
                    className={`w-full min-w-0 flex-1 rounded-2xl border-2 ${appTheme.tableHeadBorderClass} bg-white shadow-sm overflow-hidden transition-colors`}
                  >
                    {/* Vue Mobile : Cartes empilées */}
                    <div className="md:hidden flex flex-col">
                      <div className={`px-3.5 py-2.5 ${appTheme.filterBarBgClass} border-b ${appTheme.tableHeadBorderClass} flex items-center justify-between gap-2`}>
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg ${appTheme.tableHeadBgClass} text-white font-black text-xs tracking-wide shadow-sm ring-1 ring-white/60`}>
                          {sectionTitle}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-black ${appTheme.odontogramDetailText} tabular-nums`}>
                            {sectionTreatments.length}{" "}
                            {sectionTreatments.length > 1 ? "séances" : "séance"}
                          </span>
                          {onCloseSection && (
                            <button
                              type="button"
                              onClick={onCloseSection}
                              className="w-6 h-6 rounded-md bg-white/80 hover:bg-red-600 text-slate-700 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                              title={`Fermer le tableau ${sectionTitle}`}
                              aria-label={`Fermer le tableau ${sectionTitle}`}
                            >
                              <X size={13} strokeWidth={2.75} />
                            </button>
                          )}
                        </div>
                      </div>

                      {!hasTreatments && showTable && (
                        <div className="px-4 py-4 text-center text-xs font-semibold text-slate-500 bg-slate-50/40">
                          {subMeta ? subMeta.emptyMessage : texts.emptyMessage}
                        </div>
                      )}

                      {hasTreatments && (
                        <div className="divide-y divide-slate-300/80">
                          {sectionTreatments.map((t, idx) => {
                            const actName =
                              t.acte_realise ||
                              t.type ||
                              t.description ||
                              t.motif ||
                              texts.defaultActName;
                            const rawObs = (
                              t.observation ||
                              t.observations ||
                              t.note ||
                              ""
                            ).trim();
                            const priceVal = Number(t.price ?? 0);
                            const paidVal = Number(t.paid ?? 0);
                            const displayAmount = priceVal > 0 ? priceVal : paidVal;
                            const rawToothNum =
                              (t as any).toothNumber || (t as any).tooth_number;
                            const teethDisplay =
                              Array.isArray(rawToothNum) && rawToothNum.length > 0
                                ? rawToothNum.join(", ")
                                : typeof rawToothNum === "string" && rawToothNum.trim()
                                  ? rawToothNum
                                  : "";

                            return (
                              <div
                                key={`${t.id || sectionTitle}-mobile-${idx}`}
                                onClick={() => onEditTreatment(t)}
                                className="flex items-stretch cursor-pointer transition-colors active:bg-blue-50/80 select-none bg-white"
                              >
                                <div className="flex-1 min-w-0 px-3.5 py-2.5 flex flex-col justify-center space-y-1.5">
                                  <div className="flex items-start min-w-0">
                                    <span className="text-[14px] leading-snug font-bold text-slate-900">
                                      {actName}
                                    </span>
                                  </div>

                                  {cfg.showToothColumn && teethDisplay && (
                                    <div>
                                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-mono text-[11px] font-bold">
                                        {teethDisplay}
                                      </span>
                                    </div>
                                  )}

                                  {rawObs && rawObs !== "—" && (
                                    <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-2">
                                      {rawObs}
                                    </p>
                                  )}

                                  {(() => {
                                    const otherDoc = getOtherDoctorDisplayName(
                                      t.doctor,
                                      t.doctorId,
                                      currentDoctor,
                                      currentUser,
                                      loginRole,
                                      registeredDoctors,
                                      patient?.doctor,
                                      patient?.doctorId
                                    );
                                    return otherDoc ? (
                                      <div>
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                                          <Stethoscope size={11} className="shrink-0" />
                                          <span>Réalisé par {otherDoc}</span>
                                        </span>
                                      </div>
                                    ) : null;
                                  })()}
                                </div>

                                <div className="shrink-0 px-2.5 py-2 border-s flex flex-col items-center justify-center gap-0.5 bg-slate-100 border-slate-200/90">
                                  <span className="text-[11px] font-mono font-bold text-slate-600 tabular-nums whitespace-nowrap">
                                    {formatDisplayDate(t.date, l)}
                                  </span>
                                  {Boolean(t.isFree) && priceVal === 0 ? (
                                    <span className="text-xs font-black whitespace-nowrap text-emerald-700">
                                      Gratuit
                                    </span>
                                  ) : (
                                    <span className="text-xs font-mono font-black tabular-nums whitespace-nowrap text-emerald-700">
                                      {`${displayAmount.toLocaleString("fr-FR")} ${currency}`}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Vue Desktop : Tableau identique aux détails des soins */}
                    {showTable && (
                    <div className="hidden md:block overflow-x-auto w-full max-w-full">
                      <table
                        className={`w-full ${isRtl ? "text-right" : "text-left"} border-collapse text-xs`}
                      >
                        <thead>
                          <tr className={`${appTheme.filterBarBgClass} border-b ${appTheme.tableHeadBorderClass} text-[11px] font-black ${appTheme.odontogramDetailText} uppercase tracking-wider`}>
                            <th
                              className={`py-2.5 px-3.5 sm:px-4 ${appTheme.filterBarBgClass} ${appTheme.odontogramDetailText} ${cellSideBorder} border-black/10`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className={`inline-flex items-center px-2.5 py-1 rounded-lg ${appTheme.tableHeadBgClass} text-white font-black text-xs tracking-wide shadow-sm ring-1 ring-white/60`}>
                                  {sectionTitle}
                                </span>
                                {onCloseSection && (
                                  <button
                                    type="button"
                                    onClick={onCloseSection}
                                    className="w-6 h-6 rounded-md bg-white/80 hover:bg-red-600 text-slate-700 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                    title={`Fermer le tableau ${sectionTitle}`}
                                    aria-label={`Fermer le tableau ${sectionTitle}`}
                                  >
                                    <X size={13} strokeWidth={2.75} />
                                  </button>
                                )}
                              </div>
                            </th>
                            {cfg.showToothColumn && (
                              <th
                                className={`py-3 px-3.5 sm:px-4 ${appTheme.filterBarBgClass} ${appTheme.odontogramDetailText} ${cellSideBorder} border-black/10`}
                              >
                                {l === "ar"
                                  ? "السن / المنطقة"
                                  : l === "en"
                                    ? "Tooth / Area"
                                    : "Dent(s) / Zone"}
                              </th>
                            )}
                            <th
                              className={`py-3 px-3.5 sm:px-4 ${appTheme.filterBarBgClass} ${appTheme.odontogramDetailText} ${cellSideBorder} border-black/10`}
                            >
                              {l === "ar"
                                ? "ملاحظة"
                                : l === "en"
                                  ? "Observation"
                                  : "Observation"}
                            </th>
                            <th
                              className={`py-3 px-3.5 sm:px-4 ${appTheme.filterBarBgClass} ${appTheme.odontogramDetailText} ${cellSideBorder} border-black/10`}
                            >
                              {l === "ar"
                                ? "التاريخ"
                                : l === "en"
                                  ? "Date"
                                  : "Date"}
                            </th>
                            <th
                              className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} ${appTheme.filterBarBgClass} ${appTheme.odontogramDetailText} ${cellSideBorder} border-black/10`}
                            >
                              {l === "ar"
                                ? "المبلغ المطلوب"
                                : l === "en"
                                  ? "Amount Due"
                                  : "Prix à payer"}
                            </th>
                            <th
                              className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} ${appTheme.filterBarBgClass} ${appTheme.odontogramDetailText} ${cellSideBorder} border-black/10`}
                            >
                              {l === "ar"
                                ? "المبلغ المدفوع"
                                : l === "en"
                                  ? "Amount Paid"
                                  : "Prix payé"}
                            </th>
                            <th
                              className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} ${appTheme.filterBarBgClass} ${appTheme.odontogramDetailText}`}
                            >
                              Reste
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 font-medium">
                          {sectionTreatments.length > 0 ? (
                            sectionTreatments.map((t, idx) => {
                              const actName =
                                t.acte_realise ||
                                t.type ||
                                t.description ||
                                t.motif ||
                                texts.defaultActName;
                              const observationText =
                                t.observation ||
                                t.observations ||
                                t.note ||
                                "—";
                              const priceVal = Number(t.price ?? 0);
                              const paidVal = Number(t.paid ?? 0);
                              const restVal = Math.max(0, priceVal - paidVal);
                              const rawToothNum =
                                (t as any).toothNumber || (t as any).tooth_number;
                              const teethDisplay =
                                Array.isArray(rawToothNum) && rawToothNum.length > 0
                                  ? rawToothNum.join(", ")
                                  : typeof rawToothNum === "string" &&
                                      rawToothNum.trim()
                                    ? rawToothNum
                                    : l === "ar"
                                      ? "عام"
                                      : l === "en"
                                        ? "General"
                                        : "Général";

                              return (
                                <tr
                                  key={`${t.id || sectionTitle}-treatment-${idx}`}
                                  onClick={() => onEditTreatment(t)}
                                  className="hover:bg-slate-100/75 cursor-pointer transition-colors group/row select-none"
                                  title={
                                    l === "ar"
                                      ? "انقر لتعديل هذا الإجراء"
                                      : l === "en"
                                        ? "Click to edit this act"
                                        : "Cliquez pour modifier cet acte"
                                  }
                                >
                                  <td
                                    className={`py-3 px-3.5 sm:px-4 text-slate-900 font-bold ${cellSideBorder} border-slate-200`}
                                  >
                                    <div className="flex items-center">
                                      <span
                                        className={`text-[15px] [font-family:system-ui] font-bold transition-colors ${appTheme.odontogramDetailText}`}
                                      >
                                        {actName}
                                      </span>
                                    </div>
                                    {(() => {
                                      const otherDoc = getOtherDoctorDisplayName(
                                        t.doctor,
                                        t.doctorId,
                                        currentDoctor,
                                        currentUser,
                                        loginRole,
                                        registeredDoctors,
                                        patient?.doctor,
                                        patient?.doctorId
                                      );
                                      return otherDoc ? (
                                        <div className="mt-1">
                                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                                            <Stethoscope size={11} className="shrink-0" />
                                            <span>Réalisé par {otherDoc}</span>
                                          </span>
                                        </div>
                                      ) : null;
                                    })()}
                                  </td>

                                  {cfg.showToothColumn && (
                                    <td
                                      className={`py-3 px-3.5 sm:px-4 text-slate-600 font-mono text-[11px] whitespace-nowrap ${cellSideBorder} border-[#c0c7d3]`}
                                    >
                                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-bold">
                                        {teethDisplay}
                                      </span>
                                    </td>
                                  )}

                                  <td
                                    className={`py-3 px-3.5 sm:px-4 text-slate-600 max-w-xs ${cellSideBorder} border-[#c0c7d3]`}
                                  >
                                    <span
                                      className="line-clamp-2"
                                      title={observationText}
                                    >
                                      {observationText}
                                    </span>
                                  </td>

                                  <td
                                    className={`py-3 px-3.5 sm:px-4 text-slate-600 whitespace-nowrap font-mono text-[11px] ${cellSideBorder} border-[#c0c7d3]`}
                                  >
                                    {formatDisplayDate(t.date, l)}
                                  </td>

                                  <td
                                    className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-bold whitespace-nowrap ${
                                      Boolean(t.isFree) && priceVal === 0
                                        ? "text-emerald-700"
                                        : "text-slate-900 font-mono"
                                    } ${cellSideBorder} border-[#c0c7d3]`}
                                  >
                                    {Boolean(t.isFree) && priceVal === 0
                                      ? "Gratuit"
                                      : `${priceVal.toLocaleString("fr-FR")} ${currency}`}
                                  </td>

                                  <td
                                    className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-bold text-emerald-700 whitespace-nowrap font-mono ${cellSideBorder} border-[#c0c7d3]`}
                                  >
                                    {paidVal.toLocaleString("fr-FR")} {currency}
                                  </td>

                                  <td
                                    className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-bold whitespace-nowrap font-mono ${
                                      restVal > 0
                                        ? "text-red-600 font-black"
                                        : "text-slate-400"
                                    }`}
                                  >
                                    {formatResteCellText(restVal, currency)}
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td
                                colSpan={getSpecialtyTableColumnCount(cfg.showToothColumn)}
                                className="py-4 px-4 text-center text-xs font-semibold text-slate-500 bg-slate-50/40"
                              >
                                <div className="flex flex-col items-center justify-center gap-1">
                                  <span>
                                    {subMeta ? subMeta.emptyMessage : texts.emptyMessage}
                                  </span>
                                  <span className="text-[11px] font-medium text-slate-400">
                                    Cliquez sur « {actionButtonLabel} » ci-dessous pour enregistrer une séance.
                                  </span>
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                        {sectionShowTotalRow && (
                          <tfoot>
                            <tr className="bg-slate-50/70 border-t-2 border-[#c0c7d3] font-bold text-xs text-slate-800">
                              <td
                                colSpan={cfg.showToothColumn ? 4 : 3}
                                className={`py-2.5 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} ${cellSideBorder} border-[#c0c7d3]`}
                              >
                                <span className="uppercase tracking-wider text-[11px] text-[#484d54] font-black whitespace-nowrap">
                                  {activeSubType
                                    ? `Total ${activeSubType} :`
                                    : texts.totalLabel}
                                </span>
                              </td>
                              <td
                                className={`py-2.5 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-mono font-black text-slate-900 whitespace-nowrap ${cellSideBorder} border-[#c0c7d3]`}
                              >
                                {sectionTotalPrice.toLocaleString("fr-FR")} {currency}
                              </td>
                              <td
                                className={`py-2.5 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-mono font-black text-emerald-700 whitespace-nowrap ${cellSideBorder} border-[#c0c7d3]`}
                              >
                                {sectionTotalPaid.toLocaleString("fr-FR")} {currency}
                              </td>
                              <td
                                className={`py-2.5 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-mono font-black whitespace-nowrap ${
                                  sectionTotalRest > 0 ? "text-red-600" : "text-slate-400"
                                }`}
                              >
                                {formatResteCellText(sectionTotalRest, currency)}
                              </td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                    )}

                    {/* Barre d'actions en bas du cadre (ou carte compacte Ajouter si vide) */}
                    <div
                      className={`${
                        hasTreatments
                          ? "border-t py-2.5"
                          : "border-t md:border-t-0 py-3 md:py-4"
                      } border-[#c0c7d3] bg-white px-3.5 sm:px-4 flex flex-col gap-2.5`}
                    >
                      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                        {protheseSubType ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const activeArch =
                                  protheseSubType === "Prothèse totale"
                                    ? protheseTotaleArch
                                    : protheseSubType === "Prothèse partielle"
                                      ? prothesePartielleArch
                                      : null;
                                const effectiveTeeth =
                                  selectedProtheseTeethStr ||
                                  (activeArch ? formatProtheseTotaleArchLabel(activeArch) : "");
                                onAddAct("", effectiveTeeth, protheseSubType);
                              }}
                              className={`flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${appTheme.settingsSaveBtn}`}
                              title={
                                hasTreatments
                                  ? `Ajouter une séance — ${protheseSubType}`
                                  : `Ajouter — ${protheseSubType}`
                              }
                            >
                              <Plus size={14} />
                              <span>{actionButtonLabel}</span>
                            </button>

                            {(protheseSubType === "Prothèse totale" ||
                              protheseSubType === "Prothèse partielle") && (
                              <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                                {(
                                  [
                                    { value: "haut", label: "Haut" },
                                    { value: "bas", label: "Bas" },
                                    { value: "haut_bas", label: "Haut & Bas" },
                                  ] as { value: ProtheseTotaleArch; label: string }[]
                                ).map((opt) => {
                                  const isTotale = protheseSubType === "Prothèse totale";
                                  const currentArch = isTotale
                                    ? protheseTotaleArch
                                    : prothesePartielleArch;
                                  const isActive = currentArch === opt.value;
                                  return (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() =>
                                        isTotale
                                          ? handleSelectProtheseTotaleArch(
                                              isActive ? null : opt.value
                                            )
                                          : handleSelectProthesePartielleArch(
                                              isActive ? null : opt.value
                                            )
                                      }
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all cursor-pointer ${
                                        isActive
                                          ? isTotale
                                            ? "bg-[#e36c8d] text-white shadow-xs"
                                            : "bg-indigo-600 text-white shadow-xs"
                                          : "text-slate-600 hover:text-slate-900 hover:bg-white"
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {selectedProtheseTeethStr && (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 font-mono text-[11px] font-black">
                                Dent(s) : {selectedProtheseTeethStr}
                              </span>
                            )}
                          </>
                        ) : esthetiqueSubType ? (
                          <button
                            type="button"
                            onClick={() =>
                              onAddAct("", undefined, esthetiqueSubType)
                            }
                            className={`flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${appTheme.settingsSaveBtn}`}
                            title={
                              hasTreatments
                                ? `Ajouter une séance — ${esthetiqueSubType}`
                                : `Ajouter — ${esthetiqueSubType}`
                            }
                          >
                            <Plus size={14} />
                            <span>{actionButtonLabel}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onAddAct(
                                isProthese ? "Prothèse" : undefined,
                                isProthese ? selectedProtheseTeethStr : undefined
                              )
                            }
                            className={`flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 border rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${appTheme.settingsSaveBtn}`}
                            title={
                              hasTreatments
                                ? `Ajouter un nouvel acte (${sectionTitle})`
                                : `Ajouter (${sectionTitle})`
                            }
                          >
                            <Plus size={14} />
                            <span>
                              {hasTreatments
                                ? l === "ar"
                                  ? "إضافة إجراء"
                                  : l === "en"
                                    ? "Add Act"
                                    : actionButtonLabel
                                : actionButtonLabel}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );

                if (options?.hideSideColumn) {
                  return tableCardNode;
                }

                return (
                  <div
                    key={activeSubType || sectionTitle}
                    className={`w-full flex flex-col md:flex-row items-stretch md:items-center ${ODONTOGRAM_DETAIL_ROW_GAP_CLASS}`}
                  >
                    {tableCardNode}
                    <div
                      data-specialty-side-label="true"
                      className={`${ODONTOGRAM_RIGHT_COLUMN_CLASS} flex-col items-center justify-center text-center px-2 select-none pointer-events-none`}
                    >
                      <span
                        className={`uppercase font-black tracking-tight leading-[1.08] ${bigLabelColorClass} drop-shadow-xs max-w-full ${getSpecialtyBigLabelSizeClass(
                          protheseSubType,
                          esthetiqueSubType,
                          sectionTitle
                        )}`}
                      >
                        {sectionTitle}
                      </span>
                      <span className={`mt-2.5 inline-flex items-center px-3.5 py-1 rounded-full border text-xs font-bold tabular-nums shadow-xs ${appTheme.settingsBadge}`}>
                        {sectionTreatments.length}{" "}
                        {sectionTreatments.length > 1 ? "séances" : "séance"}
                      </span>
                    </div>
                  </div>
                );
              };

              const renderSpecialtyPhotosGrid = (withRightSpacer: boolean) =>
                specialtyPhotos.length > 0 ? (
                  <div
                    className={
                      withRightSpacer
                        ? `w-full flex flex-col md:flex-row items-stretch md:items-start ${ODONTOGRAM_DETAIL_ROW_GAP_CLASS}`
                        : "w-full"
                    }
                  >
                    <div
                      data-section={isParodontologie ? "parodontologie-media-card" : "specialty-media-card"}
                      className="w-full flex-1 min-w-0"
                    >
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {specialtyPhotos.map((photo, idx) => {
                          const photoRot = getPhotoRotation(photo.id, photo.rotation);
                          return (
                            <div
                              key={`${photo.id || "spec-photo"}-${idx}`}
                              className="group relative bg-slate-900 rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden hover:shadow-lg hover:border-emerald-400 transition-all aspect-[4/3] flex flex-col"
                            >
                              <div
                                onClick={() => setLightboxPhotoIndex(idx)}
                                className="relative w-full h-full bg-slate-100 overflow-hidden cursor-pointer flex items-center justify-center"
                              >
                                <div className="w-full h-full group-hover:scale-105 transition-transform duration-300">
                                  <img
                                    src={photo.url}
                                    alt="Photo clinique"
                                    style={
                                      photoRot !== 0
                                        ? {
                                            transform: `rotate(${photoRot}deg)${
                                              photoRot % 180 !== 0 ? " scale(1.35)" : ""
                                            }`,
                                          }
                                        : undefined
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDeletePhoto(photo);
                                }}
                                className="absolute bottom-0 right-0 z-10 p-1 rounded-tl-md bg-slate-950/75 hover:bg-rose-600 text-rose-300 hover:text-white opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-150 cursor-pointer"
                                title="Supprimer la photo"
                                aria-label="Supprimer la photo"
                              >
                                <Trash2 size={10} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    {withRightSpacer && (
                      <div
                        className={ODONTOGRAM_RIGHT_COLUMN_CLASS}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                ) : null;

              if (isProthese) {
                const protheseItems: {
                  key: ProtheseSectionKey;
                  label: string;
                  items: Treatment[];
                  subType?: ProtheseSubType;
                }[] = [
                  ...PROTHESE_CIRCLE_ORDER.map((subKey) => ({
                    key: subKey as ProtheseSectionKey,
                    label: subKey,
                    items: treatments.filter(
                      (t) => classifyProtheseTreatment(t) === subKey
                    ),
                    subType: subKey as ProtheseSubType,
                  })),
                  ...(unclassifiedProtheseTreatments.length > 0
                    ? [
                        {
                          key: "__unclassified_prothese__" as ProtheseSectionKey,
                          label: texts.title,
                          items: unclassifiedProtheseTreatments,
                        },
                      ]
                    : []),
                ];

                const activeProtheseItem = activeProtheseTab
                  ? protheseItems.find((item) => item.key === activeProtheseTab) || null
                  : null;

                const getProtheseCardStyle = (
                  key: ProtheseSectionKey,
                  isOpen: boolean,
                  hasData: boolean
                ) => {
                  switch (key) {
                    case "Prothèse totale":
                      return {
                        titleColor: isOpen ? "text-white" : "text-sky-700",
                        countColor: isOpen
                          ? "text-sky-100"
                          : hasData
                            ? "text-sky-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-sky-700 bg-sky-600 ring-4 ring-sky-500/25 shadow-lg"
                          : hasData
                            ? "border-sky-300 bg-white hover:border-sky-500 hover:bg-sky-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-sky-400 hover:bg-sky-50/30 shadow-xs",
                      };
                    case "Prothèse partielle":
                      return {
                        titleColor: isOpen ? "text-white" : "text-indigo-700",
                        countColor: isOpen
                          ? "text-indigo-100"
                          : hasData
                            ? "text-indigo-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-indigo-700 bg-indigo-600 ring-4 ring-indigo-500/25 shadow-lg"
                          : hasData
                            ? "border-indigo-300 bg-white hover:border-indigo-500 hover:bg-indigo-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-indigo-400 hover:bg-indigo-50/30 shadow-xs",
                      };
                    case "Bridge":
                      return {
                        titleColor: isOpen ? "text-white" : "text-violet-700",
                        countColor: isOpen
                          ? "text-violet-100"
                          : hasData
                            ? "text-violet-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-violet-700 bg-violet-600 ring-4 ring-violet-500/25 shadow-lg"
                          : hasData
                            ? "border-violet-300 bg-white hover:border-violet-500 hover:bg-violet-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-violet-400 hover:bg-violet-50/30 shadow-xs",
                      };
                    case "Implant":
                      return {
                        titleColor: isOpen ? "text-white" : "text-teal-700",
                        countColor: isOpen
                          ? "text-teal-100"
                          : hasData
                            ? "text-teal-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-teal-700 bg-teal-600 ring-4 ring-teal-500/25 shadow-lg"
                          : hasData
                            ? "border-teal-300 bg-white hover:border-teal-500 hover:bg-teal-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-teal-400 hover:bg-teal-50/30 shadow-xs",
                      };
                    default:
                      return {
                        titleColor: isOpen ? "text-white" : appTheme.odontogramDetailText,
                        countColor: isOpen ? "text-slate-200" : "text-slate-600",
                        containerClass: isOpen
                          ? "border-slate-900 bg-slate-800 ring-4 ring-slate-500/25 shadow-lg"
                          : "border-slate-200/90 bg-white hover:border-slate-400 shadow-xs",
                      };
                  }
                };

                return (
                  <div className="flex flex-col gap-4" data-specialty-tables-list="prothese">
                    <div
                      data-specialty-titles-row="prothese"
                      className={`grid grid-cols-2 ${
                        protheseItems.length >= 5 ? "md:grid-cols-5" : "md:grid-cols-4"
                      } gap-2.5 sm:gap-3 w-full items-stretch`}
                    >
                      {protheseItems.map((item) => {
                        const isOpen = activeProtheseTab === item.key;
                        const hasData = item.items.length > 0;
                        const cardStyle = getProtheseCardStyle(item.key, isOpen, hasData);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            data-specialty-title-button={item.key}
                            aria-expanded={isOpen}
                            aria-pressed={isOpen}
                            onClick={() => handleToggleProtheseTitle(item.key)}
                            className={`w-full rounded-2xl border-2 px-3 py-3.5 sm:px-4 sm:py-4 flex flex-col items-center justify-center text-center gap-1.5 transition-all duration-150 cursor-pointer active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${cardStyle.containerClass}`}
                          >
                            <span
                              className={`uppercase font-black tracking-tight leading-[1.12] text-balance text-base sm:text-lg lg:text-2xl xl:text-[26px] ${cardStyle.titleColor}`}
                            >
                              {item.label}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${cardStyle.countColor}`}
                            >
                              <span>
                                {item.items.length}{" "}
                                {item.items.length > 1 ? "séances" : "séance"}
                              </span>
                              <ChevronDown
                                size={14}
                                strokeWidth={2.75}
                                className={`transition-transform duration-200 ${
                                  isOpen ? "rotate-180" : ""
                                }`}
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {activeProtheseItem && (
                      <div className="w-full flex flex-col gap-2.5 animate-in fade-in duration-150">
                        <div
                          data-specialty-table-toolbar="prothese"
                          className="flex flex-wrap items-center justify-between gap-2.5 w-full"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const sub =
                                activeProtheseTab && activeProtheseTab !== "__unclassified_prothese__"
                                  ? activeProtheseTab
                                  : undefined;
                              const activeArch =
                                sub === "Prothèse totale"
                                  ? protheseTotaleArch
                                  : sub === "Prothèse partielle"
                                    ? prothesePartielleArch
                                    : null;
                              const effectiveTeeth =
                                selectedProtheseTeethStr ||
                                (activeArch ? formatProtheseTotaleArchLabel(activeArch) : "");
                              onAddAct(undefined, effectiveTeeth || undefined, sub);
                            }}
                            className={`h-9 md:h-10 px-4 rounded-xl bg-white hover:bg-slate-50 ${appTheme.odontogramDetailText} border border-slate-200/90 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0`}
                          >
                            <Plus
                              size={16}
                              strokeWidth={2.75}
                              className={`shrink-0 ${appTheme.odontogramDetailPlus}`}
                            />
                            <span>
                              {l === "ar"
                                ? "إضافة إجراء"
                                : l === "en"
                                  ? "Add Act"
                                  : "Ajouter un acte"}
                            </span>
                          </button>

                          <button
                            type="button"
                            data-control-button="true"
                            disabled={isUploadingPhoto}
                            onClick={async () => {
                              const urls = await pickImagesForChannel(
                                "Importer des photos cliniques",
                                photoFileInputRef
                              );
                              if (urls && urls.length > 0) {
                                await saveSpecialtyPhotos(urls);
                              }
                            }}
                            className="ml-auto h-9 md:h-10 px-4 rounded-xl text-xs font-black uppercase tracking-wider border border-emerald-600/70 transition-all cursor-pointer shadow-sm active:scale-95 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-white hover:bg-emerald-50 text-[#158924]"
                            title="Importer des photos cliniques"
                          >
                            {isUploadingPhoto ? (
                              <Loader2
                                size={15}
                                className="animate-spin shrink-0 text-emerald-700"
                              />
                            ) : (
                              <Plus
                                size={15}
                                strokeWidth={2.75}
                                className="shrink-0 text-emerald-700"
                              />
                            )}
                            <span style={{ color: "#208724" }}>Photo</span>
                          </button>
                        </div>

                        {renderTreatmentTableCard(
                          activeProtheseItem.label,
                          activeProtheseItem.items,
                          activeProtheseItem.subType,
                          undefined,
                          {
                            tableId: `prothese-table-${encodeURIComponent(activeProtheseItem.key)}`,
                            onCloseSection: () => setActiveProtheseTab(null),
                            hideSideColumn: true,
                            forceShowTable: true,
                          }
                        )}
                      </div>
                    )}

                    {renderSpecialtyPhotosGrid(false)}
                  </div>
                );
              }

              if (isEsthetique) {
                const esthetiqueItems: {
                  key: EsthetiqueSectionKey;
                  label: string;
                  items: Treatment[];
                  subType?: EsthetiqueSubType;
                }[] = [
                  ...esthetiqueSectionOrder.map((subKey) => ({
                    key: subKey as EsthetiqueSectionKey,
                    label: subKey,
                    items: treatments.filter(
                      (t) => classifyEsthetiqueTreatment(t) === subKey
                    ),
                    subType: subKey as EsthetiqueSubType,
                  })),
                  ...(unclassifiedEsthetiqueTreatments.length > 0
                    ? [
                        {
                          key: "__unclassified_esthetique__" as EsthetiqueSectionKey,
                          label: texts.title,
                          items: unclassifiedEsthetiqueTreatments,
                        },
                      ]
                    : []),
                ];

                const activeEsthetiqueItem = activeEsthetiqueTab
                  ? esthetiqueItems.find((item) => item.key === activeEsthetiqueTab) || null
                  : null;

                const getEsthetiqueCardStyle = (
                  key: EsthetiqueSectionKey,
                  isOpen: boolean,
                  hasData: boolean
                ) => {
                  switch (key) {
                    case "Facette":
                      return {
                        titleColor: isOpen ? "text-white" : "text-amber-700",
                        countColor: isOpen
                          ? "text-amber-100"
                          : hasData
                            ? "text-amber-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-amber-700 bg-amber-600 ring-4 ring-amber-500/25 shadow-lg"
                          : hasData
                            ? "border-amber-300 bg-white hover:border-amber-500 hover:bg-amber-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-amber-400 hover:bg-amber-50/30 shadow-xs",
                      };
                    case "Blanchiment":
                      return {
                        titleColor: isOpen ? "text-white" : "text-sky-700",
                        countColor: isOpen
                          ? "text-sky-100"
                          : hasData
                            ? "text-sky-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-sky-700 bg-sky-600 ring-4 ring-sky-500/25 shadow-lg"
                          : hasData
                            ? "border-sky-300 bg-white hover:border-sky-500 hover:bg-sky-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-sky-400 hover:bg-sky-50/30 shadow-xs",
                      };
                    case "Composite esthétique":
                      return {
                        titleColor: isOpen ? "text-white" : "text-emerald-700",
                        countColor: isOpen
                          ? "text-emerald-100"
                          : hasData
                            ? "text-emerald-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-emerald-700 bg-emerald-600 ring-4 ring-emerald-500/25 shadow-lg"
                          : hasData
                            ? "border-emerald-300 bg-white hover:border-emerald-500 hover:bg-emerald-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-emerald-400 hover:bg-emerald-50/30 shadow-xs",
                      };
                    case "Bijou dentaire":
                      return {
                        titleColor: isOpen ? "text-white" : "text-rose-700",
                        countColor: isOpen
                          ? "text-rose-100"
                          : hasData
                            ? "text-rose-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-rose-700 bg-rose-600 ring-4 ring-rose-500/25 shadow-lg"
                          : hasData
                            ? "border-rose-300 bg-white hover:border-rose-500 hover:bg-rose-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-rose-400 hover:bg-rose-50/30 shadow-xs",
                      };
                    case "Gingivoplastie":
                      return {
                        titleColor: isOpen ? "text-white" : "text-violet-700",
                        countColor: isOpen
                          ? "text-violet-100"
                          : hasData
                            ? "text-violet-600"
                            : "text-slate-500",
                        containerClass: isOpen
                          ? "border-violet-700 bg-violet-600 ring-4 ring-violet-500/25 shadow-lg"
                          : hasData
                            ? "border-violet-300 bg-white hover:border-violet-500 hover:bg-violet-50/40 shadow-xs"
                            : "border-slate-200/90 bg-white hover:border-violet-400 hover:bg-violet-50/30 shadow-xs",
                      };
                    default:
                      return {
                        titleColor: isOpen ? "text-white" : "text-amber-700",
                        countColor: isOpen ? "text-amber-100" : "text-slate-600",
                        containerClass: isOpen
                          ? "border-amber-700 bg-amber-600 ring-4 ring-amber-500/25 shadow-lg"
                          : "border-slate-200/90 bg-white hover:border-amber-400 shadow-xs",
                      };
                  }
                };

                return (
                  <div className="flex flex-col gap-4" data-specialty-tables-list="esthetique">
                    <div
                      data-specialty-titles-row="esthetique"
                      className={`grid grid-cols-2 sm:grid-cols-3 ${
                        esthetiqueItems.length >= 6 ? "md:grid-cols-6" : "md:grid-cols-5"
                      } gap-2.5 sm:gap-3 w-full items-stretch`}
                    >
                      {esthetiqueItems.map((item) => {
                        const isOpen = activeEsthetiqueTab === item.key;
                        const hasData = item.items.length > 0;
                        const cardStyle = getEsthetiqueCardStyle(item.key, isOpen, hasData);
                        return (
                          <button
                            key={item.key}
                            type="button"
                            data-specialty-title-button={item.key}
                            aria-expanded={isOpen}
                            aria-pressed={isOpen}
                            onClick={() => handleToggleEsthetiqueTitle(item.key)}
                            className={`w-full rounded-2xl border-2 px-2.5 py-3 sm:px-3.5 sm:py-3.5 flex flex-col items-center justify-center text-center gap-1.5 transition-all duration-150 cursor-pointer active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${cardStyle.containerClass}`}
                          >
                            <span
                              className={`uppercase font-black tracking-tight leading-[1.12] text-balance text-sm sm:text-base lg:text-lg xl:text-[20px] ${cardStyle.titleColor}`}
                            >
                              {item.label}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-bold tabular-nums ${cardStyle.countColor}`}
                            >
                              <span>
                                {item.items.length}{" "}
                                {item.items.length > 1 ? "séances" : "séance"}
                              </span>
                              <ChevronDown
                                size={14}
                                strokeWidth={2.75}
                                className={`transition-transform duration-200 ${
                                  isOpen ? "rotate-180" : ""
                                }`}
                              />
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {activeEsthetiqueItem && (
                      <div className="w-full flex flex-col gap-2.5 animate-in fade-in duration-150">
                        <div
                          data-specialty-table-toolbar="esthetique"
                          className="flex flex-wrap items-center justify-between gap-2.5 w-full"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              const sub =
                                activeEsthetiqueTab && activeEsthetiqueTab !== "__unclassified_esthetique__"
                                  ? activeEsthetiqueTab
                                  : undefined;
                              onAddAct(undefined, undefined, sub);
                            }}
                            className={`h-9 md:h-10 px-4 rounded-xl bg-white hover:bg-slate-50 ${appTheme.odontogramDetailText} border border-slate-200/90 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0`}
                          >
                            <Plus
                              size={16}
                              strokeWidth={2.75}
                              className={`shrink-0 ${appTheme.odontogramDetailPlus}`}
                            />
                            <span>
                              {l === "ar"
                                ? "إضافة إجراء"
                                : l === "en"
                                  ? "Add Act"
                                  : "Ajouter un acte"}
                            </span>
                          </button>

                          <button
                            type="button"
                            data-control-button="true"
                            disabled={isUploadingPhoto}
                            onClick={async () => {
                              const urls = await pickImagesForChannel(
                                "Importer des photos cliniques",
                                photoFileInputRef
                              );
                              if (urls && urls.length > 0) {
                                await saveSpecialtyPhotos(urls);
                              }
                            }}
                            className="ml-auto h-9 md:h-10 px-4 rounded-xl text-xs font-black uppercase tracking-wider border border-emerald-600/70 transition-all cursor-pointer shadow-sm active:scale-95 disabled:opacity-60 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-white hover:bg-emerald-50 text-[#158924]"
                            title="Importer des photos cliniques"
                          >
                            {isUploadingPhoto ? (
                              <Loader2
                                size={15}
                                className="animate-spin shrink-0 text-emerald-700"
                              />
                            ) : (
                              <Plus
                                size={15}
                                strokeWidth={2.75}
                                className="shrink-0 text-emerald-700"
                              />
                            )}
                            <span style={{ color: "#208724" }}>Photo</span>
                          </button>
                        </div>

                        {renderTreatmentTableCard(
                          activeEsthetiqueItem.label,
                          activeEsthetiqueItem.items,
                          undefined,
                          activeEsthetiqueItem.subType,
                          {
                            tableId: `esthetique-table-${encodeURIComponent(activeEsthetiqueItem.key)}`,
                            onCloseSection: () => setActiveEsthetiqueTab(null),
                            hideSideColumn: true,
                            forceShowTable: true,
                          }
                        )}
                      </div>
                    )}

                    {renderSpecialtyPhotosGrid(false)}
                  </div>
                );
              }

              const parodontologieMainNode = renderTreatmentTableCard(
                texts.title,
                treatments,
                undefined,
                undefined,
                isParodontologie ? { hideSideColumn: true } : undefined
              );

              if (isParodontologie) {
                return (
                  <div className="w-full flex flex-col gap-3 sm:gap-4">
                    {parodontologieMainNode}
                    {renderSpecialtyPhotosGrid(false)}
                  </div>
                );
              }

              return parodontologieMainNode;
            })()}
          </div>
        </main>
      </div>
    </div>
  );

  const archModalPortal = pendingArchModalType ? (
    <div
      onClick={() => setPendingArchModalType(null)}
      className="fixed inset-0 z-[260] bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-150"
    >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="prothese-arch-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border-2 border-slate-200 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
          >
            <div className={`${appTheme.settingsHeaderBg} px-5 py-3.5 flex items-center justify-between gap-3`}>
              <div className="min-w-0">
                <h3
                  id="prothese-arch-modal-title"
                  className="text-sm font-black text-white uppercase tracking-wider truncate"
                >
                  {pendingArchModalType}
                </h3>
                <p className="text-[11px] font-semibold text-sky-100 mt-0.5">
                  Choisissez l&apos;arcade avant d&apos;ouvrir le tableau
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingArchModalType(null)}
                className="w-8 h-8 rounded-xl bg-white/15 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Fermer"
                aria-label="Fermer"
              >
                <X size={16} strokeWidth={2.75} />
              </button>
            </div>

            <div className="p-5 space-y-2.5">
              {(
                [
                  {
                    value: "haut" as ProtheseTotaleArch,
                    label: "Haut",
                    desc: "Arcade supérieure (Maxillaire)",
                  },
                  {
                    value: "bas" as ProtheseTotaleArch,
                    label: "Bas",
                    desc: "Arcade inférieure (Mandibule)",
                  },
                  {
                    value: "haut_bas" as ProtheseTotaleArch,
                    label: "Haut & Bas",
                    desc: "Les deux arcades (Supérieure et Inférieure)",
                  },
                ]
              ).map((opt) => {
                const isTotale = pendingArchModalType === "Prothèse totale";
                const currentArch = isTotale
                  ? protheseTotaleArch
                  : prothesePartielleArch;
                const isSelected = currentArch === opt.value;

                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleConfirmArchModal(opt.value)}
                    className={`w-full px-4 py-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] group ${
                      isSelected
                        ? isTotale
                          ? "border-[#e36c8d] bg-rose-50/80 ring-2 ring-rose-300/60"
                          : "border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-300/60"
                        : isTotale
                          ? "border-slate-200 hover:border-[#e36c8d] hover:bg-rose-50/40 bg-white"
                          : "border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center gap-1 shrink-0 ${
                          isTotale
                            ? "bg-rose-50 border-rose-200"
                            : "bg-indigo-50 border-indigo-200"
                        }`}
                        aria-hidden="true"
                      >
                        <span
                          className={`w-5 h-1.5 rounded-full transition-colors ${
                            opt.value === "haut" || opt.value === "haut_bas"
                              ? isTotale
                                ? "bg-[#e36c8d]"
                                : "bg-indigo-600"
                              : "bg-slate-200"
                          }`}
                        />
                        <span
                          className={`w-5 h-1.5 rounded-full transition-colors ${
                            opt.value === "bas" || opt.value === "haut_bas"
                              ? isTotale
                                ? "bg-[#e36c8d]"
                                : "bg-indigo-600"
                              : "bg-slate-200"
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-slate-900">
                          {opt.label}
                        </div>
                        <div className="text-xs font-medium text-slate-500">
                          {opt.desc}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-1.5">
                      {isSelected && (
                        <span
                          className={`w-5 h-5 rounded-full text-white flex items-center justify-center ${
                            isTotale ? "bg-[#e36c8d]" : "bg-indigo-600"
                          }`}
                        >
                          <Check size={12} strokeWidth={3} />
                        </span>
                      )}
                      <ChevronRight
                        size={17}
                        className="text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-transform"
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setPendingArchModalType(null)}
                className="px-4 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-bold transition-colors cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
  ) : null;

  const lightboxPortal = activeLightboxPhoto ? (
    <div
      data-lightbox="true"
      className="fixed inset-0 z-[100000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 select-none"
      onClick={() => setLightboxPhotoIndex(-1)}
    >
      <div
        className="w-full max-w-4xl bg-slate-950 rounded-3xl border border-white/15 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRotateLightboxPhoto}
              className="w-9 h-9 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
              title="Pivoter à 90°"
              aria-label="Pivoter à 90°"
            >
              <RotateCw size={16} />
            </button>
            <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setConfirmDeletePhoto(activeLightboxPhoto)}
              className="w-9 h-9 bg-white/10 hover:bg-rose-600 text-rose-300 hover:text-white border border-white/20 hover:border-rose-500 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
              title="Supprimer la photo"
              aria-label="Supprimer la photo"
            >
              <Trash2 size={16} />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center min-w-0">
            <span className="text-xs font-mono text-white/85 tabular-nums whitespace-nowrap">
              {formatDisplayDate(activeLightboxPhoto.date, l)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setLightboxPhotoIndex(-1)}
            className="w-9 h-9 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-colors cursor-pointer flex items-center justify-center shadow-md shrink-0"
            title="Fermer"
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        <div
          className="h-[400px] sm:h-[520px] max-h-[72vh] w-full flex items-center justify-center overflow-hidden relative cursor-pointer bg-slate-950"
          onClick={() => setLightboxPhotoIndex(-1)}
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null) return;
            const touchEndX = e.changedTouches[0].clientX;
            const diff = touchStartXRef.current - touchEndX;
            if (Math.abs(diff) > 50) {
              navigateLightbox(diff > 0 ? "next" : "prev");
            }
            touchStartXRef.current = null;
          }}
        >
          {specialtyPhotos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigateLightbox("prev");
              }}
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md border border-white/25 transition-colors shadow-xl cursor-pointer"
              title="Photo précédente"
              aria-label="Photo précédente"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          {(() => {
            const rot = getPhotoRotation(activeLightboxPhoto.id, activeLightboxPhoto.rotation);
            return (
              <img
                src={activeLightboxPhoto.url}
                alt="Photo clinique"
                onClick={(e) => e.stopPropagation()}
                style={rot !== 0 ? { transform: `rotate(${rot}deg)` } : undefined}
                className={`${
                  rot % 180 !== 0
                    ? "max-w-[380px] sm:max-w-[500px] max-h-[860px] w-auto h-auto object-contain"
                    : "w-full h-full object-cover"
                } select-none cursor-default`}
              />
            );
          })()}

          {specialtyPhotos.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigateLightbox("next");
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md border border-white/25 transition-colors shadow-xl cursor-pointer"
              title="Photo suivante"
              aria-label="Photo suivante"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>

        {specialtyPhotos.length > 1 && (
          <div
            className="h-16 flex items-center justify-center gap-2 px-3 py-2 border-t border-white/10 bg-slate-900/70 overflow-x-auto max-w-full shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {specialtyPhotos.map((item, idx) => {
              const isActive = idx === lightboxPhotoIndex;
              const thumbRot = getPhotoRotation(item.id, item.rotation);
              return (
                <button
                  key={`spec-thumb-${item.id}-${idx}`}
                  type="button"
                  onClick={() => setLightboxPhotoIndex(idx)}
                  className={`relative w-11 h-11 rounded-lg overflow-hidden transition-opacity duration-150 cursor-pointer shrink-0 border-2 ${
                    isActive
                      ? "ring-2 ring-emerald-400 border-white shadow-lg opacity-100"
                      : "border-white/30 opacity-50 hover:opacity-90"
                  }`}
                  title={`${idx + 1}/${specialtyPhotos.length}`}
                >
                  <img
                    src={item.url}
                    alt=""
                    style={thumbRot !== 0 ? { transform: `rotate(${thumbRot}deg)` } : undefined}
                    className="w-full h-full object-cover"
                  />
                  {isActive && (
                    <div className="absolute inset-0 bg-emerald-500/20 pointer-events-none" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  ) : null;

  const confirmDeletePortal = confirmDeletePhoto ? (
    <div
      className="fixed inset-0 z-[100001] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={() => setConfirmDeletePhoto(null)}
    >
      <div
        className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-100 text-center space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle size={24} />
        </div>
        <div>
          <h4 className="text-base font-black text-slate-900">Supprimer cette photo ?</h4>
          <p className="text-xs text-slate-500 mt-1">Cette action est irréversible.</p>
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setConfirmDeletePhoto(null)}
            className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleDeletePhotoConfirmed}
            className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm"
          >
            Supprimer
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return typeof document !== "undefined" ? (
    <>
      <input
        ref={photoFileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleDirectPhotoFilesSelected(e.target.files);
          e.target.value = "";
        }}
      />
      {createPortal(fullScreenOverlay, document.body)}
      {archModalPortal && createPortal(archModalPortal, document.body)}
      {lightboxPortal && createPortal(lightboxPortal, document.body)}
      {confirmDeletePortal && createPortal(confirmDeletePortal, document.body)}
      {isProthese && (
        <ProtheseActsSettingsModal
          isOpen={isProtheseSettingsOpen}
          initialTab={
            activeProtheseTab && activeProtheseTab !== "__unclassified_prothese__"
              ? (activeProtheseTab as ProtheseSubTypeKey)
              : "Prothèse totale"
          }
          onClose={() => setIsProtheseSettingsOpen(false)}
        />
      )}
      {isEsthetique && (
        <EsthetiqueActsSettingsModal
          isOpen={isEsthetiqueSettingsOpen}
          initialTab={
            activeEsthetiqueTab && activeEsthetiqueTab !== "__unclassified_esthetique__"
              ? (activeEsthetiqueTab as EsthetiqueSubTypeKey)
              : "Facette"
          }
          onClose={() => setIsEsthetiqueSettingsOpen(false)}
        />
      )}
    </>
  ) : (
    <>
      {fullScreenOverlay}
      {archModalPortal}
      {lightboxPortal}
      {confirmDeletePortal}
      {isProthese && (
        <ProtheseActsSettingsModal
          isOpen={isProtheseSettingsOpen}
          initialTab={
            activeProtheseTab && activeProtheseTab !== "__unclassified_prothese__"
              ? (activeProtheseTab as ProtheseSubTypeKey)
              : "Prothèse totale"
          }
          onClose={() => setIsProtheseSettingsOpen(false)}
        />
      )}
      {isEsthetique && (
        <EsthetiqueActsSettingsModal
          isOpen={isEsthetiqueSettingsOpen}
          initialTab={
            activeEsthetiqueTab && activeEsthetiqueTab !== "__unclassified_esthetique__"
              ? (activeEsthetiqueTab as EsthetiqueSubTypeKey)
              : "Facette"
          }
          onClose={() => setIsEsthetiqueSettingsOpen(false)}
        />
      )}
    </>
  );
};

export default PatientSpecialtyPanel;
