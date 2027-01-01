import React, { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { 
  X, 
  Plus, 
  Camera, 
  Images, 
  Trash2, 
  RotateCw, 
  Upload, 
  Scan, 
  Check, 
  CheckCircle2,
  CheckSquare,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Ban,
  ChevronDown,
  LayoutGrid,
  ArrowLeft,
  Pencil,
  Stethoscope,
  Calendar
} from "lucide-react";
import { Patient, Treatment, PatientPhoto, ToothStatus } from "../../types";
import {
  isVersementTreatment as logicIsVersementTreatment,
  getPatientCreditSummary,
  resolvePerformingDoctor,
  getOtherDoctorDisplayName,
} from "../../logic";
import AddChirurgieModal from "../AddChirurgieModal";
import { useAuth } from "../../context/AuthContext";
import { useCurrency, useSettings, APP_THEME_PALETTES, normalizeAppColorTheme, getDossierGenderPalette } from "../../context/SettingsContext";
import { loadCustomQuickMotifs } from "../../lib/quickActsConfig";
import { playOptionClickSound } from "../../lib/audio";
import {
  findActSiblingTreatments,
  isValidFdiToothNumber,
  resolveActSharedGroupId,
  computeToothStatesAfterMove,
} from "../../lib/actToothSync";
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
  collectCrownOnImplantTeethSet,
} from "./AnatomicalToothSvg";
import {
  inferProtheseTotaleArch,
  isProtheseTotaleTreatment,
  isProthesePartielleTreatment,
} from "./ProtheseOdontogramSection";
import { buildInitialToothRequestKey } from "../../lib/odontogramDetailState";
import {
  collectImplantTeethSet,
  resolveOdontogramToothClickAction,
  shouldExcludeTreatmentFromToothDetails,
} from "../../lib/implantOdontogramHelper";
import {
  computeLiveInlineReste,
  formatResteCellText,
  parseInlineAmountDraft,
} from "../../lib/resteColumnHelper";
import {
  canSelectToothInMultiMode,
  formatMultiToothCountLabel,
  toggleMultiSelectedTooth,
} from "../../lib/multiToothSelection";

function formatDisplayDate(d?: string, lang?: string): string {
  if (!d) return "—";
  try {
    const parsed = new Date(d);
    if (!isNaN(parsed.getTime())) {
      const locale = lang === "ar" ? "ar-DZ" : lang === "en" ? "en-GB" : "fr-FR";
      return parsed.toLocaleDateString(locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
  } catch (e) {}
  return d;
}

function toEditableDateInput(d?: string): string {
  if (!d) return "";
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(d.trim());
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(d.trim());
  if (dmyMatch) {
    return `${dmyMatch[1].padStart(2, "0")}/${dmyMatch[2].padStart(2, "0")}/${dmyMatch[3]}`;
  }
  try {
    const parsed = new Date(d);
    if (!isNaN(parsed.getTime())) {
      const dd = String(parsed.getDate()).padStart(2, "0");
      const mm = String(parsed.getMonth() + 1).padStart(2, "0");
      const yyyy = String(parsed.getFullYear());
      return `${dd}/${mm}/${yyyy}`;
    }
  } catch {}
  return "";
}

function formatDateMaskInput(raw: string, isDeleting: boolean): string {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  if (digits.length === 0) return "";
  if (digits.length < 2) return digits;
  if (digits.length === 2) return isDeleting ? digits : `${digits}/`;
  if (digits.length < 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  if (digits.length === 4) {
    return isDeleting
      ? `${digits.slice(0, 2)}/${digits.slice(2)}`
      : `${digits.slice(0, 2)}/${digits.slice(2)}/`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseMaskedDateToIso(masked: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(masked.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function formatElapsedSince(d?: string, lang?: string): string {
  if (!d) return "";
  const parsed = new Date(d);
  if (isNaN(parsed.getTime())) return "";

  const l = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const start = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (start.getTime() >= end.getTime()) {
    return l === "ar" ? "اليوم" : l === "en" ? "Today" : "Aujourd'hui";
  }

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  if (l === "ar") {
    const parts: string[] = [];
    if (years > 0) parts.push(years === 1 ? "سنة" : years === 2 ? "سنتين" : years <= 10 ? `${years} سنوات` : `${years} سنة`);
    if (months > 0) parts.push(months === 1 ? "شهر" : months === 2 ? "شهرين" : months <= 10 ? `${months} أشهر` : `${months} شهراً`);
    if (days > 0) parts.push(days === 1 ? "يوم" : days === 2 ? "يومين" : days <= 10 ? `${days} أيام` : `${days} يوماً`);
    if (parts.length === 0) return "اليوم";
    return `منذ ${parts.join(" و ")}`;
  }

  if (l === "en") {
    const parts: string[] = [];
    if (years > 0) parts.push(`${years} ${years > 1 ? "years" : "year"}`);
    if (months > 0) parts.push(`${months} ${months > 1 ? "months" : "month"}`);
    if (days > 0) parts.push(`${days} ${days > 1 ? "days" : "day"}`);
    if (parts.length === 0) return "Today";
    if (parts.length === 1) return `${parts[0]} ago`;
    if (parts.length === 2) return `${parts[0]} and ${parts[1]} ago`;
    return `${parts[0]}, ${parts[1]} and ${parts[2]} ago`;
  }

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years > 1 ? "ans" : "an"}`);
  if (months > 0) parts.push(`${months} mois`);
  if (days > 0) parts.push(`${days} ${days > 1 ? "jours" : "jour"}`);

  if (parts.length === 0) return "Aujourd'hui";
  if (parts.length === 1) return `Il y a ${parts[0]}`;
  if (parts.length === 2) return `Il y a ${parts[0]} et ${parts[1]}`;
  return `Il y a ${parts[0]}, ${parts[1]} et ${parts[2]}`;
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

function parseActivityTimestampMs(raw?: string): number {
  if (!raw || typeof raw !== "string") return 0;
  const s = raw.trim();
  if (!s) return 0;

  const frMatch = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (frMatch) {
    return Date.UTC(Number(frMatch[3]), Number(frMatch[2]) - 1, Number(frMatch[1]));
  }

  const isoDateMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoDateMatch) {
    return Date.UTC(Number(isoDateMatch[1]), Number(isoDateMatch[2]) - 1, Number(isoDateMatch[3]));
  }

  const sqliteMatch = s.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  if (sqliteMatch) {
    const parsed = Date.parse(`${sqliteMatch[1]}-${sqliteMatch[2]}-${sqliteMatch[3]}T${sqliteMatch[4]}:${sqliteMatch[5]}:${sqliteMatch[6]}Z`);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  const parsed = Date.parse(s);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getTreatmentDateDayMs(t: Treatment): number {
  const raw = typeof t.date === "string" ? t.date.trim() : "";
  if (!raw) return 0;

  const isoDateOrMidnight = raw.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T00:00:00(?:\.000)?Z)?$/
  );
  if (isoDateOrMidnight) {
    return Date.UTC(
      Number(isoDateOrMidnight[1]),
      Number(isoDateOrMidnight[2]) - 1,
      Number(isoDateOrMidnight[3])
    );
  }

  const frMatch = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (frMatch) {
    return Date.UTC(
      Number(frMatch[3]),
      Number(frMatch[2]) - 1,
      Number(frMatch[1])
    );
  }

  const parsed = parseActivityTimestampMs(raw);
  if (parsed > 0) {
    const dt = new Date(parsed);
    return Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate());
  }
  return 0;
}

function extractIdTimestampMs(id?: string): number {
  if (!id || typeof id !== "string") return 0;
  const match = id.match(/(?:^|[^\d])(1[6-9]\d{11}|2\d{12})(?:[^\d]|$)/);
  if (!match) return 0;
  const num = Number(match[1]);
  return Number.isFinite(num) ? num : 0;
}

function getTreatmentSameDayTieMs(t: Treatment): number {
  const dateMs = parseActivityTimestampMs(t.date);
  const createdMs = parseActivityTimestampMs((t as any).created_at);
  const idMs = extractIdTimestampMs(String(t.id || ""));
  return Math.max(dateMs, createdMs, idMs);
}

function compareTreatmentsChronologicalDesc(a: Treatment, b: Treatment): number {
  const dayDiff = getTreatmentDateDayMs(b) - getTreatmentDateDayMs(a);
  if (dayDiff !== 0) return dayDiff;
  return getTreatmentSameDayTieMs(b) - getTreatmentSameDayTieMs(a);
}

function formatCreditDelay(startRaw?: string, endRaw?: string, lang?: string): string {
  if (!startRaw || !endRaw) return "—";
  const d1 = new Date(startRaw);
  const d2 = new Date(endRaw);
  if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return "—";
  const l = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const start = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate());
  const end = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate());
  if (end.getTime() <= start.getTime()) {
    return l === "ar" ? "نفس اليوم" : l === "en" ? "Same day" : "Même jour";
  }

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthDays;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (l === "ar") {
    const parts: string[] = [];
    if (years > 0) parts.push(years === 1 ? "سنة" : `${years} سنوات`);
    if (months > 0) parts.push(months === 1 ? "شهر" : `${months} أشهر`);
    if (days > 0) parts.push(days === 1 ? "يوم" : `${days} أيام`);
    return parts.length === 0 ? "نفس اليوم" : parts.join(" و ");
  }

  if (l === "en") {
    const parts: string[] = [];
    if (years > 0) parts.push(`${years} ${years > 1 ? "yrs" : "yr"}`);
    if (months > 0) parts.push(`${months} ${months > 1 ? "mos" : "mo"}`);
    if (days > 0) parts.push(`${days} d`);
    if (parts.length === 0) return "Same day";
    if (parts.length === 2) return parts.join(" and ");
    return parts.join(" ");
  }

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years > 1 ? "ans" : "an"}`);
  if (months > 0) parts.push(`${months} mois`);
  if (days > 0) parts.push(`${days} j`);

  if (parts.length === 0) return "Même jour";
  if (parts.length === 2) return parts.join(" et ");
  return parts.join(" ");
}

export interface PatientOdontogramViewProps {
  patient: Patient;
  treatments: Treatment[];
  lang?: string;
  storage?: {
    getPatientPhotos?: (patientId: string) => PatientPhoto[];
    savePhoto?: (photo: PatientPhoto) => Promise<any> | void;
    deletePhoto?: (photoId: string) => Promise<any> | void;
    saveTreatment?: (treatment: Treatment) => Promise<any>;
    updateTreatment?: (treatment: Treatment) => Promise<any>;
    deleteTreatment?: (treatmentId: string) => Promise<any>;
    [key: string]: any;
  };
  onClose?: () => void;
  onUpdatePatient?: (updated: Patient) => void;
  onAddActForTooth?: (
    tooth: string,
    category: "Soin dentaire" | "Chirurgie" | "Parodontologie" | string,
    defaultAct?: string,
    options?: { groupId?: string; forceNewGroup?: boolean }
  ) => void;
  onAddActsForMultipleTeeth?: (teeth: string[]) => void;
  onAddOrdonnance?: (tooth?: string) => void;
  initialSelectedTooth?: string | null;
  initialSelectedToothSeq?: number;
  onUpdateTreatment?: (treatment: Treatment) => Promise<void> | void;
  onDeleteTreatment?: (id: string) => Promise<void> | void;
  onSelectedToothChange?: (tooth: string | null) => void;
  showAllDetails?: boolean;
  onShowAllDetailsChange?: (show: boolean) => void;
  isExternalModalOpen?: boolean;
  onSelectOtherSpecialty?: (
    specialty:
      | "Prothèse"
      | "Esthétique"
      | "Parodontologie"
      | "Orthodontie"
      | "Autre acte général",
    subType?: string
  ) => void;
  specialtyCounts?: {
    soinsDentaireEtExo?: number;
    prothese: number;
    esthetique: number;
    parodontologie: number;
    orthodontie: number;
    autreActeGeneral?: number;
    hasSavedOdfDossier?: boolean;
  };
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  headerCenterSlot?: React.ReactNode;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse";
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

// Anatomical names for FDI teeth (French & Arabic)
const TOOTH_NAMES: Record<string, { fr: string; ar: string }> = {
  "18": { fr: "3ème molaire sup. droite (Dent de sagesse)", ar: "ضرس العقل العلوي الأيمن" },
  "17": { fr: "2ème molaire supérieure droite", ar: "الضرس الثاني العلوي الأيمن" },
  "16": { fr: "1ère molaire supérieure droite", ar: "الضرس الأول العلوي الأيمن" },
  "15": { fr: "2ème prémolaire supérieure droite", ar: "الضاحك الثاني العلوي الأيمن" },
  "14": { fr: "1ère prémolaire supérieure droite", ar: "الضاحك الأول العلوي الأيمن" },
  "13": { fr: "Canine supérieure droite", ar: "الناب العلوي الأيمن" },
  "12": { fr: "Incisive latérale supérieure droite", ar: "القاطع الجانبي العلوي الأيمن" },
  "11": { fr: "Incisive centrale supérieure droite", ar: "القاطع المركزي العلوي الأيمن" },

  "21": { fr: "Incisive centrale supérieure gauche", ar: "القاطع المركزي العلوي الأيسر" },
  "22": { fr: "Incisive latérale supérieure gauche", ar: "القاطع الجانبي العلوي الأيسر" },
  "23": { fr: "Canine supérieure gauche", ar: "الناب العلوي الأيسر" },
  "24": { fr: "1ère prémolaire supérieure gauche", ar: "الضاحك الأول العلوي الأيسر" },
  "25": { fr: "2ème prémolaire supérieure gauche", ar: "الضاحك الثاني العلوي الأيسر" },
  "26": { fr: "1ère molaire supérieure gauche", ar: "الضرس الأول العلوي الأيسر" },
  "27": { fr: "2ème molaire supérieure gauche", ar: "الضرس الثاني العلوي الأيسر" },
  "28": { fr: "3ème molaire sup. gauche (Dent de sagesse)", ar: "ضرس العقل العلوي الأيسر" },

  "48": { fr: "3ème molaire inf. droite (Dent de sagesse)", ar: "ضرس العقل السفلي الأيمن" },
  "47": { fr: "2ème molaire inférieure droite", ar: "الضرس الثاني السفلي الأيمن" },
  "46": { fr: "1ère molaire inférieure droite", ar: "الضرس الأول السفلي الأيمن" },
  "45": { fr: "2ème prémolaire inférieure droite", ar: "الضاحك الثاني السفلي الأيمن" },
  "44": { fr: "1ère prémolaire inférieure droite", ar: "الضاحك الأول السفلي الأيمن" },
  "43": { fr: "Canine inférieure droite", ar: "الناب السفلي الأيمن" },
  "42": { fr: "Incisive latérale inférieure droite", ar: "القاطع الجانبي السفلي الأيمن" },
  "41": { fr: "Incisive centrale inférieure droite", ar: "القاطع المركزي السفلي الأيمن" },

  "31": { fr: "Incisive centrale inférieure gauche", ar: "القاطع المركزي السفلي الأيسر" },
  "32": { fr: "Incisive latérale inférieure gauche", ar: "القاطع الجانبي السفلي الأيسر" },
  "33": { fr: "Canine inférieure gauche", ar: "الناب السفلي الأيسر" },
  "34": { fr: "1ère prémolaire inférieure gauche", ar: "الضاحك الأول السفلي الأيسر" },
  "35": { fr: "2ème prémolaire inférieure gauche", ar: "الضاحك الثاني السفلي الأيسر" },
  "36": { fr: "1ère molaire inférieure gauche", ar: "الضرس الأول السفلي الأيسر" },
  "37": { fr: "2ème molaire inférieure gauche", ar: "الضرس الثاني السفلي الأيسر" },
  "38": { fr: "3ème molaire inf. gauche (Dent de sagesse)", ar: "ضرس العقل السفلي الأيسر" },
};

// Categorize treatments for clear visual color coding
function getTreatmentCategory(t: Treatment): {
  key: "chirurgie" | "soin" | "prothese" | "parodontologie" | "odf" | "autre";
  label: string;
  shortLabel?: string;
  bgClass: string;
  badgeClass: string;
  borderClass: string;
  textClass: string;
} {
  if (t.type === "Autre acte général") {
    return {
      key: "autre",
      label: "Acte général",
      bgClass: "bg-teal-600",
      badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
      borderClass: "border-teal-400",
      textClass: "text-teal-600",
    };
  }

  const typeStr = `${t.type || ""} ${t.acte_realise || ""}`.toLowerCase();

  if (t.type === "Urgence") {
    return {
      key: "autre",
      label: "Urgence",
      shortLabel: "Urg.",
      bgClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      borderClass: "border-amber-400",
      textClass: "text-amber-600",
    };
  }

  if (t.type === "Visite") {
    return {
      key: "autre",
      label: "Visite / Consultation",
      shortLabel: "Visite",
      bgClass: "bg-sky-600",
      badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
      borderClass: "border-sky-400",
      textClass: "text-sky-600",
    };
  }

  if (t.type === "Chirurgie") {
    return {
      key: "chirurgie",
      label: "Chirurgie / Extraction",
      bgClass: "bg-rose-500",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
      borderClass: "border-rose-400",
      textClass: "text-rose-600",
    };
  }

  if (t.type === "Soin dentaire") {
    return {
      key: "soin",
      label: "Soin conservateur / Endodontie",
      bgClass: "bg-blue-600",
      badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
      borderClass: "border-blue-400",
      textClass: "text-blue-600",
    };
  }

  if (t.type === "Couronne" || t.type === "Prothèse" || t.type === "Bridge") {
    if (typeStr.includes("implant") || typeStr.includes("زرع")) {
      return {
        key: "prothese",
        label: "Implant / Prothèse",
        bgClass: "bg-teal-600",
        badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
        borderClass: "border-teal-400",
        textClass: "text-teal-600",
      };
    }
    return {
      key: "prothese",
      label: "Prothèse / Couronne / Bridge",
      bgClass: "bg-emerald-600",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      borderClass: "border-emerald-400",
      textClass: "text-emerald-600",
    };
  }

  if (t.type === "Parodontologie") {
    return {
      key: "parodontologie",
      label: "Parodontologie / Détartrage",
      bgClass: "bg-cyan-600",
      badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
      borderClass: "border-cyan-400",
      textClass: "text-cyan-600",
    };
  }

  if (t.type === "Orthodontie") {
    return {
      key: "odf",
      label: "Orthodontie (ODF)",
      bgClass: "bg-purple-600",
      badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
      borderClass: "border-purple-400",
      textClass: "text-purple-600",
    };
  }

  if (t.type === "Esthétique") {
    return {
      key: "autre",
      label: "Esthétique",
      shortLabel: "Esth.",
      bgClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      borderClass: "border-amber-400",
      textClass: "text-amber-600",
    };
  }

  if (
    typeStr.includes("extraction") ||
    typeStr.includes("avulsion") ||
    typeStr.includes("قلع")
  ) {
    return {
      key: "chirurgie",
      label: "Chirurgie / Extraction",
      bgClass: "bg-rose-500",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
      borderClass: "border-rose-400",
      textClass: "text-rose-600",
    };
  }

  if (
    t.type === "Urgence" ||
    typeStr.includes("urgence") ||
    typeStr.includes("abcès") ||
    typeStr.includes("abces") ||
    typeStr.includes("drainage") ||
    typeStr.includes("ouverture de chambre") ||
    typeStr.includes("alvéolite") ||
    typeStr.includes("alveolite") ||
    (t.type !== "Soin dentaire" &&
      (typeStr.includes("pansement calmant") ||
        (typeStr.includes("calmant") &&
          (typeStr.includes("eug") || typeStr.includes("irm")))))
  ) {
    return {
      key: "autre",
      label: "Urgence",
      shortLabel: "Urg.",
      bgClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      borderClass: "border-amber-400",
      textClass: "text-amber-600",
    };
  }

  if (
    t.type === "Visite" ||
    typeStr.includes("visite") ||
    typeStr.includes("consultation") ||
    typeStr.includes("contrôle") ||
    typeStr.includes("controle") ||
    typeStr.includes("devis") ||
    typeStr.includes("bilan dentaire") ||
    typeStr.includes("lecture radio") ||
    typeStr.includes("certificat")
  ) {
    return {
      key: "autre",
      label: "Visite / Consultation",
      shortLabel: "Visite",
      bgClass: "bg-sky-600",
      badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
      borderClass: "border-sky-400",
      textClass: "text-sky-600",
    };
  }

  if (typeStr.includes("implant") || typeStr.includes("زرع")) {
    return {
      key: "prothese",
      label: "Implant / Prothèse",
      bgClass: "bg-teal-600",
      badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
      borderClass: "border-teal-400",
      textClass: "text-teal-600",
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
      label: "Chirurgie / Extraction",
      bgClass: "bg-rose-500",
      badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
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
      label: "Soin conservateur / Endodontie",
      bgClass: "bg-blue-600",
      badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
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
      label: "Prothèse / Couronne / Bridge",
      bgClass: "bg-emerald-600",
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      borderClass: "border-emerald-400",
      textClass: "text-emerald-600",
    };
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
    return {
      key: "parodontologie",
      label: "Parodontologie / Détartrage",
      bgClass: "bg-cyan-600",
      badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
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
      label: "Orthodontie (ODF)",
      bgClass: "bg-purple-600",
      badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
      borderClass: "border-purple-400",
      textClass: "text-purple-600",
    };
  }

  if (
    t.type === "Urgence" ||
    typeStr.includes("urgence") ||
    typeStr.includes("abcès") ||
    typeStr.includes("abces") ||
    typeStr.includes("drainage") ||
    typeStr.includes("ouverture de chambre") ||
    typeStr.includes("alvéolite") ||
    typeStr.includes("alveolite") ||
    (t.type !== "Soin dentaire" &&
      (typeStr.includes("pansement calmant") ||
        (typeStr.includes("calmant") &&
          (typeStr.includes("eug") || typeStr.includes("irm")))))
  ) {
    return {
      key: "autre",
      label: "Urgence",
      shortLabel: "Urg.",
      bgClass: "bg-amber-500",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      borderClass: "border-amber-400",
      textClass: "text-amber-600",
    };
  }

  if (
    t.type === "Visite" ||
    typeStr.includes("visite") ||
    typeStr.includes("consultation") ||
    typeStr.includes("contrôle") ||
    typeStr.includes("controle") ||
    typeStr.includes("devis") ||
    typeStr.includes("bilan dentaire")
  ) {
    return {
      key: "autre",
      label: "Visite / Consultation",
      shortLabel: "Visite",
      bgClass: "bg-sky-600",
      badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
      borderClass: "border-sky-400",
      textClass: "text-sky-600",
    };
  }

  return {
    key: "autre",
    label: "Autre acte",
    shortLabel: "Traité",
    bgClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    borderClass: "border-amber-400",
    textClass: "text-amber-600",
  };
}

// Image compression utility
const compressImage = (dataUrl: string, maxWidth = 1920, quality = 0.75): Promise<string> => {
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
};

export const PatientOdontogramView: React.FC<PatientOdontogramViewProps> = ({
  patient,
  treatments,
  lang = "fr",
  storage,
  onClose,
  onUpdatePatient,
  onAddActForTooth,
  onAddActsForMultipleTeeth,
  initialSelectedTooth,
  initialSelectedToothSeq,
  onUpdateTreatment,
  onDeleteTreatment,
  onSelectedToothChange,
  showAllDetails: controlledShowAllDetails,
  onShowAllDetailsChange,
  isExternalModalOpen = false,
  onSelectOtherSpecialty,
  specialtyCounts,
  isMobileOpen = false,
  onCloseMobile,
  headerCenterSlot,
  lockedDoctorName = null,
  role = "doctor",
}) => {
  const l: "fr" | "ar" | "en" = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const currency = useCurrency(l);
  const { currentDoctor, currentUser, loginRole, registeredDoctors } = useAuth();
  const { receptionSettings } = useSettings();
  const resolvedColorTheme = normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme);
  const appTheme = APP_THEME_PALETTES[resolvedColorTheme];
  const isFemalePatient = useMemo(() => {
    const g = String(patient?.gender || "").toLowerCase();
    return g.includes("woman") || g.includes("femme") || g.includes("female") || g === "f" || g === "أنثى";
  }, [patient?.gender]);
  const genderPalette = getDossierGenderPalette(resolvedColorTheme, isFemalePatient);
  const [dentitionType, setDentitionType] = useState<"adult" | "child">("adult");
  const [selectedTooth, setSelectedTooth] = useState<string | null>(() => initialSelectedTooth || null);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [multiSelectedTeeth, setMultiSelectedTeeth] = useState<string[]>([]);
  useEffect(() => {
    setIsMultiSelectMode(false);
    setMultiSelectedTeeth([]);
  }, [patient?.id]);
  const [internalShowAllDetails, setInternalShowAllDetails] = useState(false);
  const showAllDetails =
    typeof controlledShowAllDetails === "boolean"
      ? controlledShowAllDetails
      : internalShowAllDetails;
  const showAllDetailsRef = useRef(showAllDetails);
  showAllDetailsRef.current = showAllDetails;
  const onShowAllDetailsChangeRef = useRef(onShowAllDetailsChange);
  onShowAllDetailsChangeRef.current = onShowAllDetailsChange;
  const setShowAllDetails = useCallback(
    (valOrUpdater: boolean | ((prev: boolean) => boolean)) => {
      const nextVal =
        typeof valOrUpdater === "function"
          ? valOrUpdater(showAllDetailsRef.current)
          : valOrUpdater;
      setInternalShowAllDetails(nextVal);
      onShowAllDetailsChangeRef.current?.(nextVal);
    },
    []
  );
  const prevPatientIdRef = useRef<string | number | undefined>(patient?.id);
  const lastAppliedInitialToothKeyRef = useRef<string | null>(null);
  const [selectedTreatmentForEdit, setSelectedTreatmentForEdit] = useState<Treatment | null>(null);
  const [isHeaderMotifModalOpen, setIsHeaderMotifModalOpen] = useState(false);
  const [headerMotifToothNum, setHeaderMotifToothNum] = useState<string | null>(null);
  const [headerMotifDraft, setHeaderMotifDraft] = useState("");
  const [isSavingHeaderMotif, setIsSavingHeaderMotif] = useState(false);

  // Inline editing states for Observation & Prix total cells
  const [editingObsTxId, setEditingObsTxId] = useState<string | null>(null);
  const [editingObsDraft, setEditingObsDraft] = useState("");
  const [isSavingInlineObs, setIsSavingInlineObs] = useState(false);
  const inlineObsSkipBlurRef = useRef(false);

  const [editingTotalPriceKey, setEditingTotalPriceKey] = useState<string | null>(null);
  const [editingTotalPriceDraft, setEditingTotalPriceDraft] = useState("");
  const [isSavingInlinePrice, setIsSavingInlinePrice] = useState(false);
  const inlinePriceSkipBlurRef = useRef(false);

  const [editingPaidTxId, setEditingPaidTxId] = useState<string | null>(null);
  const [editingPaidDraft, setEditingPaidDraft] = useState("");
  const [isSavingInlinePaid, setIsSavingInlinePaid] = useState(false);
  const inlinePaidSkipBlurRef = useRef(false);

  const [editingDateTxId, setEditingDateTxId] = useState<string | null>(null);
  const [editingDateDraft, setEditingDateDraft] = useState("");
  const [isSavingInlineDate, setIsSavingInlineDate] = useState(false);
  const inlineDateSkipBlurRef = useRef(false);

  const [editingToothKey, setEditingToothKey] = useState<string | null>(null);
  const [editingToothDraft, setEditingToothDraft] = useState("");
  const [isSavingInlineTooth, setIsSavingInlineTooth] = useState(false);
  const inlineToothSkipBlurRef = useRef(false);

  useEffect(() => {
    if (prevPatientIdRef.current !== patient?.id) {
      prevPatientIdRef.current = patient?.id;
      lastAppliedInitialToothKeyRef.current = null;
      setSelectedTooth(null);
      setShowAllDetails(false);
      setIsHeaderMotifModalOpen(false);
      setHeaderMotifToothNum(null);
      setEditingObsTxId(null);
      setEditingObsDraft("");
      setEditingTotalPriceKey(null);
      setEditingTotalPriceDraft("");
      setEditingPaidTxId(null);
      setEditingPaidDraft("");
      setEditingDateTxId(null);
      setEditingDateDraft("");
      setEditingToothKey(null);
      setEditingToothDraft("");
    }
  }, [patient?.id, setShowAllDetails]);

  useEffect(() => {
    if (controlledShowAllDetails) {
      setSelectedTooth(null);
    }
  }, [controlledShowAllDetails]);

  useEffect(() => {
    const requestKey = buildInitialToothRequestKey(
      initialSelectedTooth,
      initialSelectedToothSeq
    );
    if (!requestKey || !initialSelectedTooth) {
      lastAppliedInitialToothKeyRef.current = null;
      return;
    }
    if (lastAppliedInitialToothKeyRef.current === requestKey) {
      return;
    }
    lastAppliedInitialToothKeyRef.current = requestKey;
    const isChildTooth = [
      ...CHILD_TEETH.upper.right,
      ...CHILD_TEETH.upper.left,
      ...CHILD_TEETH.lower.right,
      ...CHILD_TEETH.lower.left,
    ].includes(initialSelectedTooth);
    const isAdultTooth = [
      ...ADULT_TEETH.upper.right,
      ...ADULT_TEETH.upper.left,
      ...ADULT_TEETH.lower.right,
      ...ADULT_TEETH.lower.left,
    ].includes(initialSelectedTooth);
    if (isChildTooth) {
      setDentitionType("child");
    } else if (isAdultTooth) {
      setDentitionType("adult");
    }
    setSelectedTooth(initialSelectedTooth);
    setShowAllDetails(false);
  }, [initialSelectedTooth, initialSelectedToothSeq, setShowAllDetails]);

  useEffect(() => {
    onSelectedToothChange?.(selectedTooth);
  }, [selectedTooth, onSelectedToothChange]);

  useEffect(() => {
    return () => {
      onSelectedToothChange?.(null);
    };
  }, [onSelectedToothChange]);

  // États des dents (Dent cariée / Dent absente) persistés par patient
  const parsePatientToothStates = useCallback((p?: Patient): Record<string, ToothStatus> => {
    if (!p) return {};
    if (p.toothStates && typeof p.toothStates === "object" && !Array.isArray(p.toothStates)) {
      return p.toothStates;
    }
    const raw = (p as any).tooth_states;
    if (typeof raw === "string" && raw.trim()) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      } catch (_) {}
    } else if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      return raw;
    }
    return {};
  }, []);

  const [toothStates, setToothStates] = useState<Record<string, ToothStatus>>(() =>
    parsePatientToothStates(patient)
  );
  const [toothContextMenu, setToothContextMenu] = useState<{
    toothNum: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    setToothStates(parsePatientToothStates(patient));
  }, [patient?.id, patient?.toothStates, (patient as any)?.tooth_states, parsePatientToothStates]);

  const protheseTotaleArch = useMemo(
    () =>
      inferProtheseTotaleArch(
        patient ? { ...patient, toothStates } : undefined,
        treatments
      ),
    [patient, toothStates, treatments]
  );
  const isUpperTotalProthese =
    dentitionType === "adult" &&
    (protheseTotaleArch === "haut" || protheseTotaleArch === "haut_bas");
  const isLowerTotalProthese =
    dentitionType === "adult" &&
    (protheseTotaleArch === "bas" || protheseTotaleArch === "haut_bas");

  const [termineReminderTeeth, setTermineReminderTeeth] = useState<Record<string, boolean>>({});
  const termineReminderTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const clearTermineReminderForTooth = useCallback((toothNum: string) => {
    const existing = termineReminderTimersRef.current[toothNum];
    if (existing) {
      clearTimeout(existing);
      delete termineReminderTimersRef.current[toothNum];
    }
    setTermineReminderTeeth((prev) => {
      if (!prev[toothNum]) return prev;
      const next = { ...prev };
      delete next[toothNum];
      return next;
    });
  }, []);

  useEffect(() => {
    Object.values(termineReminderTimersRef.current).forEach(clearTimeout);
    termineReminderTimersRef.current = {};
    setTermineReminderTeeth({});
  }, [patient?.id]);

  useEffect(() => {
    return () => {
      Object.values(termineReminderTimersRef.current).forEach(clearTimeout);
      termineReminderTimersRef.current = {};
    };
  }, []);

  useEffect(() => {
    const handleTermineReminder = (event: Event) => {
      const detail = (event as CustomEvent<{ teeth?: string[]; patientId?: string }>)?.detail;
      if (!detail || !Array.isArray(detail.teeth)) return;
      if (detail.patientId && String(detail.patientId) !== String(patient?.id)) return;

      detail.teeth.forEach((rawTooth) => {
        const toothNum = String(rawTooth).trim();
        if (!toothNum) return;

        const existingTimer = termineReminderTimersRef.current[toothNum];
        if (existingTimer) {
          clearTimeout(existingTimer);
        }

        setTermineReminderTeeth((prev) => ({ ...prev, [toothNum]: true }));

        termineReminderTimersRef.current[toothNum] = setTimeout(() => {
          delete termineReminderTimersRef.current[toothNum];
          setTermineReminderTeeth((prev) => {
            if (!prev[toothNum]) return prev;
            const next = { ...prev };
            delete next[toothNum];
            return next;
          });
        }, 3000);
      });
    };

    window.addEventListener("tooth-termine-reminder", handleTermineReminder);
    return () => window.removeEventListener("tooth-termine-reminder", handleTermineReminder);
  }, [patient?.id]);

  // Photos & Radiologies State
  const [patientPhotos, setPatientPhotos] = useState<PatientPhoto[]>(() => {
    if (storage?.getPatientPhotos && patient?.id) {
      return storage.getPatientPhotos(String(patient.id));
    }
    return [];
  });

  const [photoFilterMode, setPhotoFilterMode] = useState<"auto" | "tooth" | "all">("auto");
  const [radioFilterMode, setRadioFilterMode] = useState<"auto" | "tooth" | "all">("auto");

  // Modal State: Ajouter une photo (avec support multi-photos)
  const [isAddPhotoModalOpen, setIsAddPhotoModalOpen] = useState(false);
  const [newPhotoTooth, setNewPhotoTooth] = useState("");
  const [newPhotoCategory, setNewPhotoCategory] = useState("Pré-opératoire");
  const [newPhotoDate, setNewPhotoDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [newPhotoNote, setNewPhotoNote] = useState("");
  const [newPhotoDataUrls, setNewPhotoDataUrls] = useState<string[]>([]);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoUploadProgress, setPhotoUploadProgress] = useState<{ current: number; total: number } | null>(null);

  // Modal State: Ajouter une radio (support multi-radios)
  const [isAddRadioModalOpen, setIsAddRadioModalOpen] = useState(false);
  const [newRadioTooth, setNewRadioTooth] = useState("");
  const [newRadioType, setNewRadioType] = useState("Radio rétro-alvéolaire");
  const [newRadioDate, setNewRadioDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [newRadioObservation, setNewRadioObservation] = useState("");
  const [newRadioPrice, setNewRadioPrice] = useState<number>(0);
  const [newRadioDataUrls, setNewRadioDataUrls] = useState<string[]>([]);
  const [isUploadingRadio, setIsUploadingRadio] = useState(false);
  const [radioUploadProgress, setRadioUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const photoFileInputRef = useRef<HTMLInputElement | null>(null);
  const photoModalFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingPhotoToothRef = useRef<string>("");
  const radioFileInputRef = useRef<HTMLInputElement | null>(null);
  const radioModalFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingRadioToothRef = useRef<string>("");

  // Lightbox State
  type LightboxMedia = {
    url: string;
    title: string;
    subtitle?: string;
    date?: string;
    observation?: string;
    id?: string;
    type?: string;
    teeth?: string;
    rotation?: number;
  };

  const [photoRotations, setPhotoRotations] = useState<Record<string, number>>(() =>
    loadSavedPhotoRotations()
  );

  const getPhotoRotation = useCallback(
    (id?: string, explicitRotation?: number) => {
      if (id && Object.prototype.hasOwnProperty.call(photoRotations, id)) {
        return normalizePhotoRotation(photoRotations[id]);
      }
      return normalizePhotoRotation(explicitRotation);
    },
    [photoRotations]
  );

  const [lightboxItem, setLightboxItem] = useState<LightboxMedia | null>(null);
  const [lightboxGallery, setLightboxGallery] = useState<LightboxMedia[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number>(-1);
  const [lightboxRotate, setLightboxRotate] = useState(0);
  const [lightboxNegative, setLightboxNegative] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const toothSwipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const detailMainRef = useRef<HTMLElement | null>(null);
  const footerNavRef = useRef<HTMLElement | null>(null);

  const closeLightbox = () => {
    setLightboxItem(null);
    setLightboxGallery([]);
    setLightboxIndex(-1);
    setLightboxRotate(0);
    setLightboxNegative(false);
  };

  const navigateLightbox = useCallback(
    (direction: "next" | "prev") => {
      if (!lightboxGallery || lightboxGallery.length <= 1 || lightboxIndex < 0) return;
      const nextIdx =
        direction === "next"
          ? (lightboxIndex + 1) % lightboxGallery.length
          : (lightboxIndex - 1 + lightboxGallery.length) % lightboxGallery.length;
      const nextItem = lightboxGallery[nextIdx];
      setLightboxIndex(nextIdx);
      setLightboxItem(nextItem);
      setLightboxRotate(getPhotoRotation(nextItem?.id, nextItem?.rotation));
      setLightboxNegative(false);
    },
    [lightboxGallery, lightboxIndex, getPhotoRotation]
  );

  const handleRotateLightboxImage = () => {
    if (!lightboxItem) return;
    const nextRot = normalizePhotoRotation(lightboxRotate + 90);
    setLightboxRotate(nextRot);

    const targetId = lightboxItem.id;
    setLightboxItem((prev) => (prev ? { ...prev, rotation: nextRot } : prev));
    setLightboxGallery((prev) =>
      prev.map((m, idx) =>
        idx === lightboxIndex || (targetId && m.id === targetId)
          ? { ...m, rotation: nextRot }
          : m
      )
    );

    if (targetId) {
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
    }
  };

  // Navigation au clavier : Flèche Droite (Suivante), Flèche Gauche (Précédente), Échap (Fermer)
  useEffect(() => {
    if (!lightboxItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeLightbox();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        navigateLightbox("next");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        navigateLightbox("prev");
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxItem, navigateLightbox]);

  // Confirmation Suppression
  const [confirmDeleteDialog, setConfirmDeleteDialog] = useState<{
    id: string;
    type: "photo" | "radiology";
    label: string;
  } | null>(null);

  // Synchronisation des photos avec l'API et le storage
  useEffect(() => {
    let isMounted = true;
    if (!patient?.id) return;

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
      } catch (e) {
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
  }, [patient?.id, storage]);

  // Fermer le menu contextuel d'une dent lors d'un clic extérieur, appui sur Échap ou défilement
  useEffect(() => {
    if (!toothContextMenu) return;

    const handleCloseContextMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-tooth-context-menu]")) return;
      setToothContextMenu(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setToothContextMenu(null);
    };
    const handleScroll = () => {
      setToothContextMenu(null);
    };

    document.addEventListener("mousedown", handleCloseContextMenu);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("mousedown", handleCloseContextMenu);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [toothContextMenu]);

  const isToothInTotalProtheseArch = useCallback(
    (toothNum: string) => {
      if (dentitionType !== "adult") return false;
      const quadrant = Math.floor(Number(toothNum) / 10);
      const isUpper =
        quadrant === 1 || quadrant === 2 || quadrant === 5 || quadrant === 6;
      return (isUpper && isUpperTotalProthese) || (!isUpper && isLowerTotalProthese);
    },
    [dentitionType, isUpperTotalProthese, isLowerTotalProthese]
  );

  const handleToothContextMenu = (e: React.MouseEvent, toothNum: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (
      isToothInTotalProtheseArch(toothNum) ||
      implantTeethSet.has(toothNum) ||
      treatmentsByTooth.has(toothNum)
    ) {
      setToothContextMenu(null);
      return;
    }
    const menuWidth = 200;
    const menuHeight = 168;
    const x = Math.max(8, Math.min(e.clientX, window.innerWidth - menuWidth - 8));
    const y = Math.max(8, Math.min(e.clientY, window.innerHeight - menuHeight - 8));
    setToothContextMenu({ toothNum, x, y });
  };

  const handleToggleToothState = async (toothNum: string, targetState: ToothStatus) => {
    if (implantTeethSet.has(toothNum) || treatmentsByTooth.has(toothNum)) {
      setToothContextMenu(null);
      return;
    }
    const nextStates: Record<string, ToothStatus> = { ...toothStates };
    if (nextStates[toothNum] === targetState) {
      delete nextStates[toothNum];
    } else {
      nextStates[toothNum] = targetState;
    }

    setToothStates(nextStates);
    setToothContextMenu(null);
    if (nextStates[toothNum] === "absent" && selectedTooth === toothNum) {
      setSelectedTooth(null);
    }
    onUpdatePatient?.({ ...patient, toothStates: nextStates });

    if (patient?.id) {
      try {
        await fetch(`/api/patients/${patient.id}/tooth-states`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toothStates: nextStates }),
        });
      } catch (err) {
        console.error("Failed to save tooth states:", err);
      }
    }
  };

  const handleToggleToothTermine = async (toothNum: string) => {
    const nextStates: Record<string, ToothStatus> = { ...toothStates };
    if (nextStates[toothNum] === "termine") {
      delete nextStates[toothNum];
    } else {
      if (!treatmentsByTooth.has(toothNum)) {
        return;
      }
      nextStates[toothNum] = "termine";
      clearTermineReminderForTooth(toothNum);
    }

    setToothStates(nextStates);
    onUpdatePatient?.({ ...patient, toothStates: nextStates });

    if (patient?.id) {
      try {
        await fetch(`/api/patients/${patient.id}/tooth-states`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toothStates: nextStates }),
        });
      } catch (err) {
        console.error("Failed to save tooth completed state:", err);
      }
    }
  };

  // Clic gauche sur une dent : si prothèse totale -> ouvrir Prothèse ; si dent traitée ou implant -> afficher/masquer ses détails seuls ; si absente -> inactif ; sinon -> ouvrir la fenêtre d'ajout d'acte
  const handleToothClick = (e: React.MouseEvent, toothNum: string) => {
    e.stopPropagation();
    setToothContextMenu(null);
    const hasTreatments =
      (treatmentsByTooth.get(toothNum)?.length || 0) > 0 ||
      getTreatmentsForTooth(toothNum).length > 0;
    const isTotalProtheseArch = isToothInTotalProtheseArch(toothNum);
    const isImplantTooth = implantTeethSet.has(toothNum);
    const isAbsentTooth = !hasTreatments && toothStates[toothNum] === "absent";

    if (isMultiSelectMode) {
      if (
        !canSelectToothInMultiMode({
          isTotalProtheseArch,
          isImplantTooth,
          isAbsent: isAbsentTooth,
        })
      ) {
        return;
      }
      setMultiSelectedTeeth((prev) => toggleMultiSelectedTooth(prev, toothNum));
      return;
    }

    const action = resolveOdontogramToothClickAction({
      toothNum,
      isTotalProtheseArch: isToothInTotalProtheseArch(toothNum),
      isImplantTooth: implantTeethSet.has(toothNum),
      hasDetailTreatments: hasTreatments,
      isAbsent: toothStates[toothNum] === "absent",
    });

    if (action.type === "open_specialty") {
      setSelectedTooth(null);
      onSelectOtherSpecialty?.(action.specialty, action.subType);
      return;
    }
    if (action.type === "noop") {
      return;
    }
    if (action.type === "toggle_tooth_details") {
      if (selectedTooth === toothNum) {
        setSelectedTooth(null);
      } else {
        setShowAllDetails(false);
        setSelectedTooth(toothNum);
        setNewPhotoTooth(toothNum);
        setNewRadioTooth(toothNum);
      }
      return;
    }
    setSelectedTooth(null);
    if (onAddActForTooth) {
      onAddActForTooth(toothNum, "Soin dentaire");
    }
  };

  // Désélectionner la dent et masquer les détails des soins et photos lors d'un DOUBLE-CLIC dans le vide / espace vide
  useEffect(() => {
    if (!selectedTooth) return;

    let lastTouchTime = 0;

    const shouldIgnoreTarget = (target: HTMLElement | null): boolean => {
      if (!target) return true;
      if (target.closest("[data-tooth-cell]")) return true;
      if (target.closest("[data-tooth-context-menu]")) return true;
      if (target.closest("[data-tooth-details]")) return true;
      if (target.closest('[data-section="tooth-media-card"]')) return true;
      if (target.closest("[data-control-button]")) return true;
      if (
        target.closest("[role='dialog']") ||
        target.closest(".fixed") ||
        target.closest(".modal") ||
        target.closest("[data-lightbox]")
      ) {
        return true;
      }
      return false;
    };

    const handleOutsideDoubleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (shouldIgnoreTarget(target)) return;

      // Double-clic dans le vide / espace vide -> désélectionner la dent et fermer les détails et photos
      if (selectedTooth) setSelectedTooth(null);
    };

    const handleTouchEnd = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (shouldIgnoreTarget(target)) return;

      const now = Date.now();
      if (now - lastTouchTime < 350) {
        // Double-tap dans le vide sur écran tactile
        if (selectedTooth) setSelectedTooth(null);
        lastTouchTime = 0;
      } else {
        lastTouchTime = now;
      }
    };

    document.addEventListener("dblclick", handleOutsideDoubleClick);
    document.addEventListener("touchend", handleTouchEnd);
    return () => {
      document.removeEventListener("dblclick", handleOutsideDoubleClick);
      document.removeEventListener("touchend", handleTouchEnd);
    };
  }, [selectedTooth]);

  // Helper pour extraire la dent associée à une photo
  const getPhotoTooth = (photo: PatientPhoto): string | null => {
    if (photo.treatmentKey) {
      const matchedTx = treatments.find((t) => String(t.id) === String(photo.treatmentKey));
      if (matchedTx) {
        const tn = (matchedTx as any).toothNumber || (matchedTx as any).tooth_number;
        if (Array.isArray(tn) && tn.length > 0) return tn.join(", ");
        if (typeof tn === "string" && tn.trim()) return tn;
      }
    }
    const tagStr = photo.tag || "";
    const matchDent = tagStr.match(/Dent\s*#?\s*(\d{2})/i);
    if (matchDent) return matchDent[1];

    const matchNum = tagStr.match(/\b([1-4][1-8]|[5-8][1-5])\b/);
    if (matchNum) return matchNum[1];

    if ((photo as any).toothNumber) {
      const raw = (photo as any).toothNumber;
      return Array.isArray(raw) ? raw.join(", ") : String(raw);
    }
    return null;
  };

  // Helper pour la catégorie de photo clinique
  const getPhotoCategory = (photo: PatientPhoto): string => {
    const tagStr = photo.tag || "";
    if (tagStr.includes("Pré-opératoire") || tagStr.includes("pre-op")) return "Pré-opératoire";
    if (tagStr.includes("Per-opératoire") || tagStr.includes("per-op")) return "Per-opératoire";
    if (tagStr.includes("Post-opératoire") || tagStr.includes("post-op")) return "Post-opératoire";
    if (tagStr.includes("Contrôle") || tagStr.includes("Suivi")) return "Suivi / Contrôle";
    if (tagStr.includes("Esthétique") || tagStr.includes("Sourire")) return "Esthétique";
    if (photo.type === "session_photo_1") return "Séance (Photo 1)";
    if (photo.type === "session_photo_2") return "Séance (Photo 2)";
    if (photo.type === "status") return "Bilan initial";
    if (photo.type === "analysis") return "Analyse";
    return "Clinique générale";
  };

  // Helper pour l'observation d'une photo
  const getPhotoObservation = (photo: PatientPhoto): string => {
    if ((photo as any).notes) return (photo as any).notes;
    if ((photo as any).observation) return (photo as any).observation;
    const tagStr = photo.tag || "";
    if (tagStr.includes("|")) {
      const parts = tagStr.split("|");
      return parts[parts.length - 1].trim();
    }
    if (photo.treatmentKey) {
      const matchedTx = treatments.find((t) => String(t.id) === String(photo.treatmentKey));
      if (matchedTx && (matchedTx.observation || matchedTx.acte_realise)) {
        return matchedTx.observation || matchedTx.acte_realise || "—";
      }
    }
    return "—";
  };

  // Liste des photos cliniques (hors radios) avec déduplication stricte par ID
  const clinicalPhotos = useMemo(() => {
    const seen = new Set<string>();
    const uniqueList: PatientPhoto[] = [];
    for (const p of patientPhotos) {
      if (!p || !p.id) continue;
      if (!seen.has(p.id)) {
        seen.add(p.id);
        uniqueList.push(p);
      }
    }

    return uniqueList
      .filter((p) => p.type !== "xray")
      .map((p) => ({
        ...p,
        tooth: getPhotoTooth(p),
        category: getPhotoCategory(p),
        observation: getPhotoObservation(p),
      }));
  }, [patientPhotos, treatments]);

  // Liste combinée des examens radiologiques et clichés
  const radiologyList = useMemo(() => {
    const list: {
      id: string;
      type: string;
      teeth: string;
      date: string;
      imageUrl?: string;
      observation: string;
      price: number;
      paid: number;
      photoId?: string;
      photoRotation?: number;
      treatmentId?: string;
    }[] = [];

    const matchedPhotoIds = new Set<string>();
    const seenTxIds = new Set<string>();

    // 1. Actes radiologiques depuis treatments
    treatments.forEach((t) => {
      if (t.isVersement) return;
      const txIdStr = String(t.id ?? "");
      if (txIdStr && seenTxIds.has(txIdStr)) return;
      if (txIdStr) seenTxIds.add(txIdStr);
      const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""}`.toLowerCase();
      const isRadio =
        t.type === "Radiologie" ||
        typeStr.includes("radio") ||
        typeStr.includes("panoramique") ||
        typeStr.includes("téléradio") ||
        typeStr.includes("teleradio") ||
        typeStr.includes("cbct") ||
        typeStr.includes("scanner") ||
        typeStr.includes("cliché") ||
        typeStr.includes("cliche") ||
        typeStr.includes("rétro-alvéolaire") ||
        typeStr.includes("retro-alveolaire") ||
        typeStr.includes("bite-wing");

      if (!isRadio) return;

      const linkedPhoto = patientPhotos.find(
        (p) =>
          p.type === "xray" &&
          (String(p.treatmentKey) === String(t.id) ||
            (p.tag && p.tag.includes(String(t.id))))
      );
      if (linkedPhoto) {
        matchedPhotoIds.add(linkedPhoto.id);
      }

      const tn = (t as any).toothNumber || (t as any).tooth_number;
      const teethStr =
        Array.isArray(tn) && tn.length > 0
          ? tn.join(", ")
          : typeof tn === "string" && tn.trim()
          ? tn
          : "Général / Arcade";

      list.push({
        id: `rad-tx-${t.id}`,
        type: t.acte_realise || t.type || "Radio rétro-alvéolaire",
        teeth: teethStr,
        date: t.date || new Date().toISOString(),
        imageUrl: linkedPhoto?.url,
        observation: t.observation || t.note || t.description || "—",
        price: Number(t.price ?? 0),
        paid: Number(t.paid ?? 0),
        photoId: linkedPhoto?.id,
        photoRotation: linkedPhoto?.rotation,
        treatmentId: t.id,
      });
    });

    // 2. Photos de type 'xray' non encore associées à un traitement
    patientPhotos.forEach((p) => {
      if (p.type !== "xray") return;
      if (matchedPhotoIds.has(p.id)) return;

      const tooth = getPhotoTooth(p) || "Panoramique / Général";
      const tagStr = p.tag || "";
      let radioType = "Radio numérique";
      if (tagStr.toLowerCase().includes("panoramique")) radioType = "Panoramique dentaire";
      else if (tagStr.toLowerCase().includes("rétro") || tagStr.toLowerCase().includes("retro")) radioType = "Radio rétro-alvéolaire";
      else if (tagStr.toLowerCase().includes("télé") || tagStr.toLowerCase().includes("tele")) radioType = "Téléradiographie";
      else if (tagStr.toLowerCase().includes("cbct") || tagStr.toLowerCase().includes("cone beam")) radioType = "Cone Beam (CBCT 3D)";
      else if (tagStr.toLowerCase().includes("bite-wing") || tagStr.toLowerCase().includes("bitewing")) radioType = "Radio Bite-wing";

      list.push({
        id: `rad-photo-${p.id}`,
        type: radioType,
        teeth: tooth,
        date: p.date || new Date().toISOString(),
        imageUrl: p.url,
        observation: getPhotoObservation(p),
        price: 0,
        paid: 0,
        photoId: p.id,
        photoRotation: p.rotation,
      });
    });

    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [treatments, patientPhotos]);

  // Filtrage selon la dent sélectionnée : affichage strict pour la dent sélectionnée
  const displayedPhotos = useMemo(() => {
    if (!selectedTooth) return [];
    return clinicalPhotos.filter((p) => {
      const tooth = p.tooth || "";
      return tooth.includes(selectedTooth);
    });
  }, [clinicalPhotos, selectedTooth]);

  const displayedRadiologies = useMemo(() => {
    if (!selectedTooth) return [];
    return radiologyList.filter((r) => {
      return r.teeth.includes(selectedTooth);
    });
  }, [radiologyList, selectedTooth]);

  const uploadedPhotosCount = useMemo(
    () => displayedPhotos.filter((p) => Boolean(p?.url)).length,
    [displayedPhotos]
  );

  const uploadedRadiosCount = useMemo(
    () => displayedRadiologies.filter((r) => Boolean(r?.imageUrl)).length,
    [displayedRadiologies]
  );

  // Liste combinée pour la navigation dans la lightbox
  const currentGalleryMedia = useMemo<LightboxMedia[]>(() => {
    const list: LightboxMedia[] = [];

    displayedPhotos.forEach((photo) => {
      list.push({
        url: photo.url,
        title:
          photo.category && photo.category !== "Clinique générale"
            ? `Photo clinique - ${photo.category}`
            : "Photo clinique",
        subtitle: photo.tooth ? `Dent #${photo.tooth}` : "Examen général",
        date: photo.date,
        observation: photo.observation !== "—" ? photo.observation : undefined,
        id: photo.id,
        type: "photo",
        teeth: photo.tooth || undefined,
        rotation: getPhotoRotation(photo.id, photo.rotation),
      });
    });

    displayedRadiologies.forEach((item) => {
      if (item.imageUrl) {
        const mediaId = item.photoId || item.id;
        list.push({
          url: item.imageUrl,
          title: `Radiographie - ${item.type}`,
          subtitle: `Dent(s) / Région : ${item.teeth}`,
          date: item.date,
          observation: item.observation !== "—" ? item.observation : undefined,
          id: mediaId,
          type: "radiology",
          teeth: item.teeth,
          rotation: getPhotoRotation(mediaId, item.photoRotation),
        });
      }
    });

    return list;
  }, [displayedPhotos, displayedRadiologies, getPhotoRotation]);

  const openLightboxWithItem = useCallback(
    (item: LightboxMedia, customGallery?: LightboxMedia[]) => {
      const baseGallery =
        customGallery && customGallery.length > 0
          ? customGallery
          : currentGalleryMedia;
      const gallery = baseGallery.length > 0 ? baseGallery : [item];
      const targetIdx = gallery.findIndex(
        (m) => (item.id && m.id === item.id) || m.url === item.url
      );
      const resolvedItem = targetIdx >= 0 ? gallery[targetIdx] : item;
      setLightboxGallery(gallery);
      setLightboxIndex(targetIdx >= 0 ? targetIdx : 0);
      setLightboxItem(resolvedItem);
      setLightboxRotate(getPhotoRotation(resolvedItem.id, resolvedItem.rotation));
      setLightboxNegative(false);
    },
    [currentGalleryMedia, getPhotoRotation]
  );

  const readFilesAsDataUrls = async (files: File[]): Promise<string[]> => {
    const urls = await Promise.all(
      files.map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = (ev) => resolve((ev.target?.result as string) || "");
            reader.onerror = () => resolve("");
            reader.readAsDataURL(file);
          })
      )
    );
    return urls.filter(Boolean);
  };

  const pickImagesForChannel = async (
    channel: "photos" | "radios",
    title: string,
    fallbackRef: React.RefObject<HTMLInputElement | null>
  ): Promise<string[] | null> => {
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.pickMediaFiles) {
      try {
        const res = await electronAPI.pickMediaFiles({
          key: channel,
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
          id: channel === "photos" ? "saned-clinical-photos" : "saned-dental-radios",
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

  // Fonctions pour l'ajout multi-photos
  const handlePhotoFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    readFilesAsDataUrls(Array.from(files)).then((results) => {
      if (results.length > 0) {
        setNewPhotoDataUrls((prev) => [...prev, ...results]);
      }
    });
  };

  const handleRemovePhotoFromBatch = (indexToRemove: number) => {
    setNewPhotoDataUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Fonctions pour l'ajout multi-radios
  const handleRadioFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    readFilesAsDataUrls(Array.from(files)).then((results) => {
      if (results.length > 0) {
        setNewRadioDataUrls((prev) => [...prev, ...results]);
      }
    });
  };

  const handleRemoveRadioFromBatch = (indexToRemove: number) => {
    setNewRadioDataUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Actions d'ajout et suppression
  const handleAddPhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPhotoDataUrls.length === 0 || !patient?.id) return;
    setIsUploadingPhoto(true);
    setPhotoUploadProgress({ current: 0, total: newPhotoDataUrls.length });

    try {
      const toothToUse = selectedTooth || newPhotoTooth || "";
      const tagContent = toothToUse
        ? `Dent #${toothToUse} - Photo clinique`
        : "Photo clinique";
      const fullTag = newPhotoNote.trim()
        ? `${tagContent} | ${newPhotoNote.trim()}`
        : tagContent;

      const createdPhotos: PatientPhoto[] = [];

      for (let i = 0; i < newPhotoDataUrls.length; i++) {
        setPhotoUploadProgress({ current: i + 1, total: newPhotoDataUrls.length });
        const rawUrl = newPhotoDataUrls[i];
        const compressed = await compressImage(rawUrl);
        const photoId = `photo-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 6)}`;

        const newPhoto: PatientPhoto = {
          id: photoId,
          patientId: String(patient.id),
          type: "general",
          tag: fullTag,
          date: new Date().toISOString(),
          url: compressed,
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

      // Envoi groupé à l'API serveur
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
      setIsAddPhotoModalOpen(false);
      setNewPhotoDataUrls([]);
      setNewPhotoNote("");
    } catch (err) {
      console.error("Failed to add photos", err);
    } finally {
      setIsUploadingPhoto(false);
      setPhotoUploadProgress(null);
    }
  };

  const savePhotoDataUrls = async (validUrls: string[], explicitTooth?: string) => {
    if (validUrls.length === 0 || !patient?.id) return;
    setIsUploadingPhoto(true);
    try {
      const toothToUse =
        explicitTooth || pendingPhotoToothRef.current || selectedTooth || newPhotoTooth || "";
      const tagContent = toothToUse
        ? `Dent #${toothToUse} - Photo clinique`
        : "Photo clinique";
      const createdPhotos: PatientPhoto[] = [];

      for (let i = 0; i < validUrls.length; i++) {
        const compressedUrl = await compressImage(validUrls[i]);
        const photoId = `photo-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 6)}`;
        const newPhoto: PatientPhoto = {
          id: photoId,
          patientId: String(patient.id),
          type: "general",
          tag: tagContent,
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
      console.error("Failed to upload photo directly", err);
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleDirectPhotoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0 || !patient?.id) return;
    const validUrls = await readFilesAsDataUrls(Array.from(files));
    await savePhotoDataUrls(
      validUrls,
      pendingPhotoToothRef.current || selectedTooth || newPhotoTooth
    );
  };

  const handleAddRadioSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patient?.id || newRadioDataUrls.length === 0) return;
    setIsUploadingRadio(true);
    setRadioUploadProgress({ current: 0, total: newRadioDataUrls.length });

    try {
      const toothToUse = selectedTooth || newRadioTooth || "";
      const tagContent = toothToUse
        ? `Dent #${toothToUse} - Radio`
        : "Radio";

      const createdRadios: PatientPhoto[] = [];

      for (let i = 0; i < newRadioDataUrls.length; i++) {
        setRadioUploadProgress({ current: i + 1, total: newRadioDataUrls.length });
        const rawUrl = newRadioDataUrls[i];
        const compressedUrl = await compressImage(rawUrl);
        const radioId = `radio-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 6)}`;

        const newRadio: PatientPhoto = {
          id: radioId,
          patientId: String(patient.id),
          type: "xray",
          tag: tagContent,
          date: new Date().toISOString(),
          url: compressedUrl,
        };

        if (storage?.savePhoto) {
          try {
            await storage.savePhoto(newRadio);
          } catch (err) {
            console.warn("storage.savePhoto failed", err);
          }
        }

        createdRadios.push(newRadio);
      }

      // Envoi groupé à l'API serveur
      try {
        await fetch("/api/photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(createdRadios),
        });
      } catch (err) {
        console.warn("fetch /api/photos failed", err);
      }

      setPatientPhotos((prev) => {
        const seen = new Set<string>();
        const combined = [...createdRadios, ...prev];
        return combined.filter((p) => {
          if (!p || !p.id || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });

      // Enregistrer également l'acte radiologique si prix > 0 ou si souhaité
      if (storage?.saveTreatment && newRadioPrice > 0) {
        const performingDoc = resolvePerformingDoctor(
          currentDoctor,
          currentUser,
          loginRole,
          registeredDoctors
        );
        const newTx: Treatment = {
          id: `rad-tx-${Date.now()}`,
          patientId: String(patient.id),
          toothNumber: newRadioTooth ? [newRadioTooth] : [],
          type: "Radiologie",
          acte_realise: newRadioType,
          price: Number(newRadioPrice || 0),
          paid: 0,
          date: newRadioDate || new Date().toISOString(),
          observation: newRadioObservation,
          doctor: performingDoc?.doctor,
          doctorId: performingDoc?.doctorId,
        };
        await storage.saveTreatment(newTx);
      }

      setIsAddRadioModalOpen(false);
      setNewRadioDataUrls([]);
      setNewRadioObservation("");
      setNewRadioPrice(0);
    } catch (err) {
      console.error("Failed to add radio", err);
    } finally {
      setIsUploadingRadio(false);
      setRadioUploadProgress(null);
    }
  };

  const saveRadioDataUrls = async (validUrls: string[], explicitTooth?: string) => {
    if (validUrls.length === 0 || !patient?.id) return;
    setIsUploadingRadio(true);
    try {
      const toothToUse =
        explicitTooth || pendingRadioToothRef.current || selectedTooth || newRadioTooth || "";
      const tagContent = toothToUse ? `Dent #${toothToUse} - Radio` : "Radio";
      const createdRadios: PatientPhoto[] = [];

      for (let i = 0; i < validUrls.length; i++) {
        const compressedUrl = await compressImage(validUrls[i]);
        const radioId = `radio-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 6)}`;
        const newRadio: PatientPhoto = {
          id: radioId,
          patientId: String(patient.id),
          type: "xray",
          tag: tagContent,
          date: new Date().toISOString(),
          url: compressedUrl,
        };

        if (storage?.savePhoto) {
          try {
            await storage.savePhoto(newRadio);
          } catch (err) {
            console.warn("storage.savePhoto failed", err);
          }
        }
        createdRadios.push(newRadio);
      }

      try {
        await fetch("/api/photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(createdRadios),
        });
      } catch (err) {
        console.warn("fetch /api/photos failed", err);
      }

      setPatientPhotos((prev) => {
        const seen = new Set<string>();
        const combined = [...createdRadios, ...prev];
        return combined.filter((p) => {
          if (!p || !p.id || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });
    } catch (err) {
      console.error("Failed to upload radio directly", err);
    } finally {
      setIsUploadingRadio(false);
    }
  };

  const handleDirectRadioFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0 || !patient?.id) return;
    const validUrls = await readFilesAsDataUrls(Array.from(files));
    await saveRadioDataUrls(
      validUrls,
      pendingRadioToothRef.current || selectedTooth || newRadioTooth
    );
  };

  const handleDeleteItemConfirmed = async () => {
    if (!confirmDeleteDialog) return;
    const { id, type } = confirmDeleteDialog;
    try {
      if (type === "photo" || type === "radiology") {
        if (storage?.deletePhoto) {
          await storage.deletePhoto(id);
        } else {
          await fetch(`/api/photos/${id}`, { method: "DELETE" });
        }
        setPatientPhotos((prev) => prev.filter((p) => p.id !== id));
        if (lightboxItem && lightboxItem.id === id) {
          const remaining = lightboxGallery.filter((item) => item.id !== id);
          if (remaining.length === 0) {
            closeLightbox();
          } else {
            const nextIdx = Math.min(Math.max(0, lightboxIndex), remaining.length - 1);
            const nextMedia = remaining[nextIdx];
            setLightboxGallery(remaining);
            setLightboxIndex(nextIdx);
            setLightboxItem(nextMedia);
            setLightboxRotate(getPhotoRotation(nextMedia?.id, nextMedia?.rotation));
            setLightboxNegative(false);
          }
        }
      }
    } catch (err) {
      console.error("Failed to delete", err);
    } finally {
      setConfirmDeleteDialog(null);
    }
  };

  const isVersementTreatment = useCallback((t: Treatment) => {
    return logicIsVersementTreatment(t);
  }, []);

  const extractToothKeys = useCallback((t: Treatment): string[] => {
    const rawTeeth: string[] = [];
    const tn = (t as any).toothNumber ?? (t as any).tooth_number;
    if (Array.isArray(tn)) {
      rawTeeth.push(...tn.map(String));
    } else if (typeof tn === "string" && (tn as string).trim()) {
      rawTeeth.push(...(tn as string).split(/[\s,]+/));
    }

    return Array.from(new Set(rawTeeth.map((s) => String(s).trim()).filter(Boolean)));
  }, []);

  // Group clinical (non-versement) treatments by tooth number for tooth details (excluding non-implant specialties)
  const treatmentsByTooth = useMemo(() => {
    const map = new Map<string, Treatment[]>();

    treatments.forEach((t) => {
      if (shouldExcludeTreatmentFromToothDetails(t)) return;

      const uniqueTeeth = extractToothKeys(t);

      uniqueTeeth.forEach((tooth) => {
        const list = map.get(tooth) || [];
        if (!list.some((existing) => String(existing.id) === String(t.id))) {
          list.push(t);
        }
        map.set(tooth, list);
      });
    });

    map.forEach((list, tooth) => {
      list.sort(compareTreatmentsChronologicalDesc);
      map.set(tooth, list);
    });

    return map;
  }, [treatments, extractToothKeys]);

  // Keep implant treatments indexed separately so the main odontogram still renders implant icons & tooltips
  const implantTreatmentsByTooth = useMemo(() => {
    const map = new Map<string, Treatment[]>();

    treatments.forEach((t) => {
      if (isVersementTreatment(t) || !hasImplantTreatment([t])) return;

      const uniqueTeeth = extractToothKeys(t);
      uniqueTeeth.forEach((tooth) => {
        const list = map.get(tooth) || [];
        if (!list.some((existing) => String(existing.id) === String(t.id))) {
          list.push(t);
        }
        map.set(tooth, list);
      });
    });

    map.forEach((list, tooth) => {
      list.sort(compareTreatmentsChronologicalDesc);
      map.set(tooth, list);
    });

    return map;
  }, [treatments, isVersementTreatment, extractToothKeys]);

  const implantTeethSet = useMemo(
    () => collectImplantTeethSet(treatments, extractToothKeys),
    [treatments, extractToothKeys]
  );

  const crownOnImplantTeethSet = useMemo(
    () => collectCrownOnImplantTeethSet(treatments, extractToothKeys),
    [treatments, extractToothKeys]
  );

  // Group versement rows (e.g. Versement de crédit) by tooth number
  const versementsByTooth = useMemo(() => {
    const map = new Map<string, Treatment[]>();

    treatments.forEach((t) => {
      if (!isVersementTreatment(t)) return;

      const uniqueTeeth = extractToothKeys(t);
      uniqueTeeth.forEach((tooth) => {
        const list = map.get(tooth) || [];
        if (!list.some((existing) => String(existing.id) === String(t.id))) {
          list.push(t);
        }
        map.set(tooth, list);
      });
    });

    return map;
  }, [treatments, isVersementTreatment, extractToothKeys]);

  const getTreatmentsForTooth = useCallback(
    (toothNum: string): Treatment[] => {
      const clinical = treatmentsByTooth.get(toothNum) || [];
      const versements = [...(versementsByTooth.get(toothNum) || [])].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      if (versements.length === 0) return clinical;

      const usedVersementIds = new Set<string>();
      const ordered: Treatment[] = [];

      clinical.forEach((t) => {
        ordered.push(t);
        const tGroupKeys = new Set(
          [t.groupId, t.id].filter((v): v is string => Boolean(v && String(v).trim()))
        );
        versements.forEach((v) => {
          const vId = String(v.id);
          if (usedVersementIds.has(vId)) return;
          const vGid = v.groupId ? String(v.groupId).trim() : "";
          if (vGid && tGroupKeys.has(vGid)) {
            ordered.push(v);
            usedVersementIds.add(vId);
          }
        });
      });

      versements.forEach((v) => {
        if (!usedVersementIds.has(String(v.id))) {
          ordered.push(v);
        }
      });

      return ordered;
    },
    [treatmentsByTooth, versementsByTooth]
  );

  const splitToothTreatmentsIntoTables = useCallback(
    (toothTxList: Treatment[]) => {
      const clinical = toothTxList.filter((t) => !isVersementTreatment(t));
      const versements = toothTxList.filter((t) => isVersementTreatment(t));

      if (clinical.length === 0) {
        return toothTxList.length > 0
          ? [
              {
                groupId:
                  toothTxList[0]?.groupId ||
                  String(toothTxList[0]?.id || "__legacy__"),
                treatments: toothTxList,
              },
            ]
          : [];
      }

      const hasExplicitGroup = new Map<string, Treatment[]>();
      const legacyItems: Treatment[] = [];

      clinical.forEach((t) => {
        const rawGid = t.groupId ? String(t.groupId).trim() : "";
        if (rawGid) {
          const list = hasExplicitGroup.get(rawGid) || [];
          list.push(t);
          hasExplicitGroup.set(rawGid, list);
        } else {
          legacyItems.push(t);
        }
      });

      const buckets: { groupId: string; isLegacy?: boolean; items: Treatment[] }[] = [];
      if (legacyItems.length > 0) {
        buckets.push({
          groupId: String(legacyItems[0].id || "__legacy__"),
          isLegacy: true,
          items: legacyItems,
        });
      }
      hasExplicitGroup.forEach((items, gid) => {
        buckets.push({ groupId: gid, items });
      });

      const usedVersementIds = new Set<string>();
      const tables = buckets.map((bucket) => {
        const memberIds = new Set(
          bucket.items
            .flatMap((t) => [
              t.groupId ? String(t.groupId).trim() : "",
              String(t.id),
            ])
            .filter(Boolean)
        );
        const matchingVersements = versements.filter((v) => {
          const vId = String(v.id);
          if (usedVersementIds.has(vId)) return false;
          const vGid = v.groupId ? String(v.groupId).trim() : "";
          if (vGid && memberIds.has(vGid)) {
            usedVersementIds.add(vId);
            return true;
          }
          return false;
        });

        const sortedItems = [...bucket.items].sort(compareTreatmentsChronologicalDesc);
        const combined = [...sortedItems, ...matchingVersements];
        const latestClinical = sortedItems[0];
        return {
          groupId: bucket.isLegacy ? "__legacy__" : bucket.groupId,
          treatments: combined,
          sortScore: latestClinical ? new Date(latestClinical.date).getTime() : 0,
        };
      });

      const remainingVersements = versements.filter(
        (v) => !usedVersementIds.has(String(v.id))
      );
      if (remainingVersements.length > 0 && tables.length > 0) {
        tables[0].treatments.push(...remainingVersements);
      }

      tables.sort((a, b) => b.sortScore - a.sortScore);
      return tables;
    },
    [isVersementTreatment]
  );

  const selectedToothTreatments = useMemo(() => {
    if (!selectedTooth) return [];
    return getTreatmentsForTooth(selectedTooth);
  }, [selectedTooth, getTreatmentsForTooth]);

  // Ordre visuel des dents dans l'arcade active (gauche -> droite, haut puis bas)
  const orderedArchTeeth = useMemo(() => {
    const arch = dentitionType === "adult" ? ADULT_TEETH : CHILD_TEETH;
    return [
      ...arch.upper.right,
      ...arch.upper.left,
      ...arch.lower.right,
      ...arch.lower.left,
    ];
  }, [dentitionType]);

  // Liste des dents traitées de l'arcade active dans l'ordre visuel
  const treatedTeethInArch = useMemo(() => {
    return orderedArchTeeth.filter(
      (toothNum) => (treatmentsByTooth.get(toothNum)?.length || 0) > 0
    );
  }, [orderedArchTeeth, treatmentsByTooth]);

  // Liste globale des dents traitées (Adulte puis Lactéal) en secours
  const allOrderedTreatedTeeth = useMemo(() => {
    const fullOrder = [
      ...ADULT_TEETH.upper.right,
      ...ADULT_TEETH.upper.left,
      ...ADULT_TEETH.lower.right,
      ...ADULT_TEETH.lower.left,
      ...CHILD_TEETH.upper.right,
      ...CHILD_TEETH.upper.left,
      ...CHILD_TEETH.lower.right,
      ...CHILD_TEETH.lower.left,
    ];
    const seen = new Set<string>();
    const ordered: string[] = [];
    fullOrder.forEach((t) => {
      if ((treatmentsByTooth.get(t)?.length || 0) > 0 && !seen.has(t)) {
        seen.add(t);
        ordered.push(t);
      }
    });
    treatmentsByTooth.forEach((list, t) => {
      if (list.length > 0 && !seen.has(t)) {
        seen.add(t);
        ordered.push(t);
      }
    });
    return ordered;
  }, [treatmentsByTooth]);

  // Ordre de la vue Détail : dent avec le dernier traitement clinique (par date du soin) en haut, la plus ancienne en bas
  const toothChronologicalScoreMap = useMemo(() => {
    const scoreMap = new Map<
      string,
      { dayMs: number; tieMs: number; fallbackMs: number }
    >();

    allOrderedTreatedTeeth.forEach((toothNum) => {
      const clinicalList = treatmentsByTooth.get(toothNum) || [];
      let maxDayMs = 0;
      let maxTieMs = 0;

      clinicalList.forEach((t) => {
        const dayMs = getTreatmentDateDayMs(t);
        const tieMs = getTreatmentSameDayTieMs(t);
        if (dayMs > maxDayMs) {
          maxDayMs = dayMs;
          maxTieMs = tieMs;
        } else if (dayMs === maxDayMs && tieMs > maxTieMs) {
          maxTieMs = tieMs;
        }
      });

      let fallbackMs = 0;
      (versementsByTooth.get(toothNum) || []).forEach((v) => {
        const ts = getTreatmentDateDayMs(v) || parseActivityTimestampMs(v.date);
        if (ts > fallbackMs) fallbackMs = ts;
      });
      clinicalPhotos.forEach((p) => {
        if ((p.tooth || "").includes(toothNum)) {
          const ts = parseActivityTimestampMs(p.date);
          if (ts > fallbackMs) fallbackMs = ts;
        }
      });
      radiologyList.forEach((r) => {
        if (r.teeth.includes(toothNum)) {
          const ts = parseActivityTimestampMs(r.date);
          if (ts > fallbackMs) fallbackMs = ts;
        }
      });

      scoreMap.set(toothNum, { dayMs: maxDayMs, tieMs: maxTieMs, fallbackMs });
    });

    return scoreMap;
  }, [
    allOrderedTreatedTeeth,
    treatmentsByTooth,
    versementsByTooth,
    clinicalPhotos,
    radiologyList,
  ]);

  const detailOrderedTreatedTeeth = useMemo(() => {
    return [...allOrderedTreatedTeeth].sort((a, b) => {
      const sA = toothChronologicalScoreMap.get(a) || {
        dayMs: 0,
        tieMs: 0,
        fallbackMs: 0,
      };
      const sB = toothChronologicalScoreMap.get(b) || {
        dayMs: 0,
        tieMs: 0,
        fallbackMs: 0,
      };

      if (sB.dayMs !== sA.dayMs) return sB.dayMs - sA.dayMs;
      if (sB.tieMs !== sA.tieMs) return sB.tieMs - sA.tieMs;
      if (sB.fallbackMs !== sA.fallbackMs) return sB.fallbackMs - sA.fallbackMs;
      return allOrderedTreatedTeeth.indexOf(a) - allOrderedTreatedTeeth.indexOf(b);
    });
  }, [allOrderedTreatedTeeth, toothChronologicalScoreMap]);

  const detailEntries = useMemo(() => {
    const entries: {
      kind: "tooth";
      key: string;
      dayMs: number;
      tieMs: number;
      fallbackMs: number;
    }[] = detailOrderedTreatedTeeth.map((toothNum) => {
      const score = toothChronologicalScoreMap.get(toothNum) || {
        dayMs: 0,
        tieMs: 0,
        fallbackMs: 0,
      };
      return {
        kind: "tooth",
        key: toothNum,
        dayMs: score.dayMs,
        tieMs: score.tieMs,
        fallbackMs: score.fallbackMs,
      };
    });

    return entries.sort((a, b) => {
      if (b.dayMs !== a.dayMs) return b.dayMs - a.dayMs;
      if (b.tieMs !== a.tieMs) return b.tieMs - a.tieMs;
      return b.fallbackMs - a.fallbackMs;
    });
  }, [
    detailOrderedTreatedTeeth,
    toothChronologicalScoreMap,
  ]);

  const treatedChildTeethCount = useMemo(() => {
    const childTeeth = [
      ...CHILD_TEETH.upper.right,
      ...CHILD_TEETH.upper.left,
      ...CHILD_TEETH.lower.right,
      ...CHILD_TEETH.lower.left,
    ];
    return childTeeth.filter(
      (toothNum) => (treatmentsByTooth.get(toothNum)?.length || 0) > 0
    ).length;
  }, [treatmentsByTooth]);

  // Navigation clavier (Flèche Droite / Flèche Gauche) entre les dents traitées
  useEffect(() => {
    if (!selectedTooth) return;

    const handleToothArrowNavigation = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

      // Ne pas interférer avec la lightbox, les modales ou les menus ouverts
      if (
        lightboxItem ||
        isAddPhotoModalOpen ||
        isAddRadioModalOpen ||
        selectedTreatmentForEdit ||
        confirmDeleteDialog ||
        toothContextMenu
      ) {
        return;
      }

      // Ne pas interférer lorsqu'un champ texte est actif
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl) {
        const tag = activeEl.tagName.toLowerCase();
        if (
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          activeEl.isContentEditable
        ) {
          return;
        }
      }

      // Ne pas interférer si une modale externe ou un overlay plein écran est ouvert
      const hasOpenOverlay = Array.from(
        document.querySelectorAll<HTMLElement>('[role="dialog"], .fixed.inset-0')
      ).some((el) => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== "none" &&
          style.visibility !== "hidden"
        );
      });
      if (hasOpenOverlay) return;

      const direction = e.key === "ArrowRight" ? 1 : -1;
      let nextTooth: string | null = null;

      if (treatedTeethInArch.length > 0) {
        const currentTreatedIdx = treatedTeethInArch.indexOf(selectedTooth);
        if (currentTreatedIdx !== -1) {
          if (treatedTeethInArch.length <= 1) return;
          const nextIdx =
            (currentTreatedIdx + direction + treatedTeethInArch.length) %
            treatedTeethInArch.length;
          nextTooth = treatedTeethInArch[nextIdx];
        } else {
          const archIdx = orderedArchTeeth.indexOf(selectedTooth);
          if (archIdx !== -1) {
            for (let step = 1; step <= orderedArchTeeth.length; step++) {
              const candidateIdx =
                (archIdx + direction * step + orderedArchTeeth.length) %
                orderedArchTeeth.length;
              const candidate = orderedArchTeeth[candidateIdx];
              if ((treatmentsByTooth.get(candidate)?.length || 0) > 0) {
                nextTooth = candidate;
                break;
              }
            }
          } else {
            nextTooth =
              direction === 1
                ? treatedTeethInArch[0]
                : treatedTeethInArch[treatedTeethInArch.length - 1];
          }
        }
      } else if (allOrderedTreatedTeeth.length > 0) {
        const idx = allOrderedTreatedTeeth.indexOf(selectedTooth);
        if (idx !== -1) {
          if (allOrderedTreatedTeeth.length <= 1) return;
          nextTooth =
            allOrderedTreatedTeeth[
              (idx + direction + allOrderedTreatedTeeth.length) %
                allOrderedTreatedTeeth.length
            ];
        } else {
          nextTooth =
            direction === 1
              ? allOrderedTreatedTeeth[0]
              : allOrderedTreatedTeeth[allOrderedTreatedTeeth.length - 1];
        }
      }

      if (!nextTooth || nextTooth === selectedTooth) return;

      e.preventDefault();
      const targetTooth = nextTooth;

      // Basculer automatiquement entre Adulte et Lactéal si nécessaire
      const isChildTooth = [
        ...CHILD_TEETH.upper.right,
        ...CHILD_TEETH.upper.left,
        ...CHILD_TEETH.lower.right,
        ...CHILD_TEETH.lower.left,
      ].includes(targetTooth);
      const isAdultTooth = [
        ...ADULT_TEETH.upper.right,
        ...ADULT_TEETH.upper.left,
        ...ADULT_TEETH.lower.right,
        ...ADULT_TEETH.lower.left,
      ].includes(targetTooth);
      if (isChildTooth && dentitionType !== "child") {
        setDentitionType("child");
      } else if (isAdultTooth && dentitionType !== "adult") {
        setDentitionType("adult");
      }

      setSelectedTooth(targetTooth);
      setNewPhotoTooth(targetTooth);
      setNewRadioTooth(targetTooth);

      // Déplacer le focus si l'utilisateur avait le focus sur une cellule dentaire
      if (activeEl?.closest("[data-tooth-cell]")) {
        requestAnimationFrame(() => {
          const buttons = document.querySelectorAll<HTMLButtonElement>(
            `[data-tooth-cell="true"][data-tooth-num="${targetTooth}"]`
          );
          for (const btn of Array.from(buttons)) {
            if (btn.offsetParent !== null) {
              btn.focus({ preventScroll: true });
              break;
            }
          }
        });
      }
    };

    window.addEventListener("keydown", handleToothArrowNavigation);
    return () => window.removeEventListener("keydown", handleToothArrowNavigation);
  }, [
    selectedTooth,
    dentitionType,
    treatedTeethInArch,
    orderedArchTeeth,
    allOrderedTreatedTeeth,
    treatmentsByTooth,
    lightboxItem,
    isAddPhotoModalOpen,
    isAddRadioModalOpen,
    selectedTreatmentForEdit,
    confirmDeleteDialog,
    toothContextMenu,
  ]);

  const prevTreatedTeethRef = useRef<Set<string>>(new Set());
  const prevTreatedPatientIdRef = useRef<string | number | undefined>(patient?.id);

  // Lorsqu'une dent possède déjà un traitement (soin, chirurgie, prothèse, etc.), supprimer son état carie/absent/délabrée.
  // Inversement, si tous les traitements d'une dent viennent d'être supprimés, supprimer son état "termine".
  useEffect(() => {
    if (!patient?.id) return;

    if (prevTreatedPatientIdRef.current !== patient.id) {
      prevTreatedPatientIdRef.current = patient.id;
      prevTreatedTeethRef.current = new Set(treatmentsByTooth.keys());
    }

    const hadPriorTreatmentsForTooth = (tooth: string) =>
      prevTreatedTeethRef.current.has(tooth) || treatments.length > 0;

    const statesToClear = Object.keys(toothStates).filter((tooth) => {
      if (tooth.startsWith("__")) return false;
      const toothList = treatmentsByTooth.get(tooth) || [];
      const toothImplantList = implantTreatmentsByTooth.get(tooth) || [];
      if (toothList.length > 0 || toothImplantList.length > 0) {
        const hasSoin = toothList.some((t) => getTreatmentCategory(t).key === "soin");
        if (toothStates[tooth] === "termine") {
          return !hasSoin;
        }
        return true;
      }
      return toothStates[tooth] === "termine" && hadPriorTreatmentsForTooth(tooth);
    });

    const hasProtheseTotaleTx = treatments.some(isProtheseTotaleTreatment);
    const hasProthesePartielleTx = treatments.some(isProthesePartielleTreatment);
    const shouldClearProtheseTotale =
      !hasProtheseTotaleTx &&
      (toothStates as Record<string, unknown>).__protheseTotaleArch !== undefined;
    const shouldClearProthesePartielle =
      !hasProthesePartielleTx &&
      (toothStates as Record<string, unknown>).__prothesePartielleArch !== undefined;

    prevTreatedTeethRef.current = new Set(treatmentsByTooth.keys());

    if (
      statesToClear.length === 0 &&
      !shouldClearProtheseTotale &&
      !shouldClearProthesePartielle
    ) {
      return;
    }

    const nextStates: Record<string, ToothStatus> = { ...toothStates };
    statesToClear.forEach((tooth) => {
      delete nextStates[tooth];
    });
    if (shouldClearProtheseTotale) {
      delete (nextStates as Record<string, unknown>).__protheseTotaleArch;
    }
    if (shouldClearProthesePartielle) {
      delete (nextStates as Record<string, unknown>).__prothesePartielleArch;
    }

    setToothStates(nextStates);
    onUpdatePatient?.({ ...patient, toothStates: nextStates });

    fetch(`/api/patients/${patient.id}/tooth-states`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toothStates: nextStates }),
    }).catch((err) => {
      console.error("Failed to sync tooth states:", err);
    });
  }, [treatments, treatmentsByTooth, implantTreatmentsByTooth, toothStates, patient, onUpdatePatient]);


  // Helper to render an individual tooth button
  const renderToothCell = (toothNum: string) => {
    const toothTreatments = treatmentsByTooth.get(toothNum) || [];
    const toothImplantTreatments = implantTreatmentsByTooth.get(toothNum) || [];
    const cellTreatments =
      toothImplantTreatments.length > 0
        ? [
            ...toothImplantTreatments,
            ...toothTreatments.filter(
              (t) =>
                !toothImplantTreatments.some(
                  (imp) => String(imp.id) === String(t.id)
                )
            ),
          ]
        : toothTreatments;
    const soinTreatments = toothTreatments.filter(
      (t) => getTreatmentCategory(t).key === "soin"
    );
    const hasTreatments = cellTreatments.length > 0;
    const hasSoinTreatment = soinTreatments.length > 0;
    const toothState = toothStates[toothNum];
    const isToothTermine = hasSoinTreatment && toothState === "termine";
    const isCarie = !hasTreatments && toothState === "carie";
    const isAbsent = !hasTreatments && toothState === "absent";
    const isDelabre = !hasTreatments && toothState === "delabre";
    const isSelected = !isAbsent && selectedTooth === toothNum;

    // Determine badge and color if treated (prioritize implant, then extraction/chirurgie, then prothese)
    const isImplant =
      toothImplantTreatments.length > 0 || implantTeethSet.has(toothNum);
    const isCrownOnImplant =
      isImplant &&
      (hasCrownOnImplantTreatment(cellTreatments) ||
        crownOnImplantTeethSet.has(toothNum));
    const surgeryTreatment = hasTreatments
      ? cellTreatments.find((t) => getTreatmentCategory(t).key === "chirurgie")
      : undefined;
    const protheseTreatment = hasTreatments
      ? cellTreatments.find((t) => getTreatmentCategory(t).key === "prothese")
      : undefined;
    const isExtracted = Boolean(surgeryTreatment) && !isImplant;
    const extractionType = isExtracted
      ? getExtractionTypeFromTreatments(cellTreatments)
      : null;
    const dominantCategory = hasTreatments
      ? getTreatmentCategory(
          isImplant
            ? protheseTreatment ||
                cellTreatments.find((t) => hasImplantTreatment([t])) ||
                cellTreatments[0]
            : surgeryTreatment || protheseTreatment || cellTreatments[0]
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
          (t) => getTreatmentCategory(t).key === "soin"
        )
        ? "soin"
        : null
      : dominantCategory?.key === "prothese"
      ? null
      : ((dominantCategory?.key as ToothClinicalCategoryKey) || null);

    const baseTooltip = hasTreatments
      ? cellTreatments
          .map((t) => t.acte_realise || t.type || t.description || t.motif || "")
          .map((s) => s.trim())
          .filter(Boolean)
          .join("\n")
      : "";
    const toothTooltip = isToothTermine
      ? [baseTooltip, l === "ar" ? "الحالة: علاج مكتمل" : l === "en" ? "Status: Completed" : "Statut : Acte terminé"].filter(Boolean).join("\n")
      : baseTooltip || undefined;

    const quadrant = Math.floor(Number(toothNum) / 10);
    const isUpper =
      quadrant === 1 || quadrant === 2 || quadrant === 5 || quadrant === 6;

    const isAdultMode = dentitionType === "adult";
    const isTotalProtheseTooth =
      isAdultMode &&
      ((isUpper && isUpperTotalProthese) || (!isUpper && isLowerTotalProthese));
    const isThirdMolar = toothNum.endsWith("8");
    const showProstheticEndCap = isTotalProtheseTooth && isThirdMolar;

    const multiSelectIndex = isMultiSelectMode ? multiSelectedTeeth.indexOf(toothNum) : -1;
    const isMultiSelected = multiSelectIndex !== -1;
    const isMultiSelectable =
      isMultiSelectMode &&
      canSelectToothInMultiMode({
        isTotalProtheseArch: isTotalProtheseTooth,
        isImplantTooth: isImplant,
        isAbsent,
      });

    return (
      <button
        key={`tooth-${toothNum}`}
        data-tooth-cell="true"
        data-tooth-num={toothNum}
        data-multi-selected={isMultiSelected ? "true" : undefined}
        aria-pressed={isMultiSelectMode ? isMultiSelected : undefined}
        type="button"
        onClick={(e) => handleToothClick(e, toothNum)}
        onContextMenu={(e) => {
          if (!isTotalProtheseTooth && !isMultiSelectMode) {
            handleToothContextMenu(e, toothNum);
          }
        }}
        style={isAdultMode ? { flex: `${getAnatomicalToothTightWidth(toothNum)} 1 0%` } : undefined}
        className={`group relative flex flex-col items-center justify-between ${
          isAdultMode
            ? "py-0.5 px-0 sm:py-1 sm:px-0 rounded-xl border min-w-0 h-[124px] sm:h-[144px] md:h-[152px] lg:h-[164px] xl:h-[170px]"
            : "py-1 px-0.5 sm:py-1.5 sm:px-1 rounded-lg sm:rounded-2xl border sm:border-2 w-full min-w-0 h-[106px] sm:h-[128px]"
        } transition-all ${
          isMultiSelectMode
            ? isMultiSelectable
              ? "cursor-pointer"
              : "cursor-not-allowed opacity-45"
            : isTotalProtheseTooth
            ? "cursor-pointer"
            : isAbsent
            ? "cursor-default"
            : "cursor-pointer"
        } select-none ${
          isAdultMode
            ? isTotalProtheseTooth
              ? "border-transparent bg-transparent"
              : isMultiSelected
              ? "border-transparent bg-emerald-100/90 ring-2 ring-inset ring-emerald-600 shadow-sm z-10"
              : isMultiSelectable
              ? hasTreatments
                ? "border-[#375fc3] bg-[#f1f6fa] hover:bg-emerald-100/80 hover:ring-1 hover:ring-inset hover:ring-emerald-500/70"
                : "border-transparent bg-transparent hover:bg-emerald-50/70 hover:ring-1 hover:ring-inset hover:ring-emerald-400/70"
              : isSelected
              ? "border-transparent bg-blue-50/90 ring-2 ring-inset ring-blue-500 shadow-sm z-10"
              : isAbsent
              ? "border-transparent bg-transparent hover:bg-slate-50/50"
              : hasTreatments
              ? "border-[#375fc3] bg-[#f1f6fa] hover:bg-[#e5eef7]"
              : isToothTermine
              ? "border-transparent bg-transparent hover:bg-blue-50/50"
              : isCarie
              ? "border-transparent bg-transparent hover:bg-slate-50/70"
              : "border-transparent bg-transparent hover:bg-blue-50/40"
            : isMultiSelected
            ? "border-emerald-600 ring-2 ring-emerald-500/35 bg-emerald-50/85 shadow-md z-10"
            : isMultiSelectable
            ? hasTreatments
              ? "border-transparent bg-[#9ab3ee] hover:border-emerald-500 hover:bg-emerald-100/80 shadow-xs"
              : "border-slate-300/70 bg-white/60 hover:border-emerald-500 hover:bg-emerald-50/70"
            : isSelected
            ? "border-blue-600 ring-2 ring-blue-500/30 bg-blue-50/60 shadow-md z-10"
            : isAbsent
            ? "border-transparent bg-transparent hover:bg-slate-50/50"
            : isExtracted
            ? "border-dashed border-rose-300/80 bg-rose-50/25 hover:bg-rose-50/50"
            : hasTreatments
            ? "border-transparent bg-[#9ab3ee] hover:bg-[#8aa5ea] shadow-xs hover:shadow-md"
            : isToothTermine
            ? "border-blue-400 bg-blue-50/40 hover:bg-blue-50/70 shadow-xs"
            : isCarie
            ? "border-slate-300 bg-white/60 hover:border-slate-500 hover:bg-white/80"
            : "border-slate-300/70 bg-white/55 hover:border-blue-300 hover:bg-white/75"
        }`}
        title={
          isMultiSelectMode
            ? isMultiSelectable
              ? isMultiSelected
                ? `Retirer la dent ${toothNum} de la sélection`
                : `Sélectionner la dent ${toothNum}`
              : `Dent ${toothNum} non sélectionnable`
            : isTotalProtheseTooth
            ? "Prothèse totale — Cliquer pour ouvrir Prothèse et implant"
            : isImplant
              ? [toothTooltip, "Cliquer pour ouvrir la page Implant"].filter(Boolean).join("\n")
              : toothTooltip
        }
      >
        {isMultiSelected && !isTotalProtheseTooth && (
          <span
            className={`pointer-events-none absolute ${
              isUpper ? "bottom-1 left-1" : "top-1 left-1"
            } min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-[9px] font-black bg-emerald-600 text-white border border-white shadow-sm z-20`}
          >
            {multiSelectIndex + 1}
          </span>
        )}

        {isSelected && !isMultiSelectMode && !isTotalProtheseTooth && (
          <span
            className="absolute -top-3 sm:-top-3.5 left-1/2 -translate-x-1/2 w-6 h-4 sm:w-7 sm:h-[18px] rounded-md sm:rounded-lg bg-red-600 text-white border-[1.5px] sm:border-2 border-white shadow-md flex items-center justify-center z-20"
            title={l === "ar" ? "إغلاق تفاصيل السن" : l === "en" ? "Close tooth details" : "Fermer les détails de la dent"}
          >
            <X size={12} strokeWidth={3.2} />
          </span>
        )}

        {!isTotalProtheseTooth && hasSoinTreatment && !isToothTermine && (
          <span
            className={`pointer-events-none absolute ${
              isUpper ? "bottom-1 right-1" : "top-1 right-1"
            } w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center text-[8px] sm:text-[9px] font-black bg-yellow-400 text-slate-950 border border-amber-500 shadow-xs z-10`}
          >
            {soinTreatments.length}
          </span>
        )}

        {isUpper && (
          isTotalProtheseTooth ? (
            <span className="h-[10px] sm:h-3 leading-none" aria-hidden="true" />
          ) : (
            <span
              className={`pointer-events-none font-mono text-[10px] sm:text-xs font-black leading-none ${
                isSelected
                  ? "text-blue-700 font-extrabold"
                  : isAbsent
                  ? "text-slate-400"
                  : isExtracted && extractionType === "chirurgicale"
                  ? "text-[#9F1239]"
                  : hasTreatments
                  ? dominantCategory?.key === "autre"
                    ? "text-slate-700"
                    : dominantCategory?.textClass
                  : isCarie
                  ? "text-slate-900"
                  : "text-slate-700"
              }`}
            >
              {toothNum}
            </span>
          )
        )}

        <div
          className={`pointer-events-none w-full flex-1 min-h-0 flex items-center justify-center ${
            isTotalProtheseTooth || isAdultMode ? "px-0 py-0" : "px-0.5 py-0.5"
          }`}
        >
          {isTotalProtheseTooth ? (
            <AnatomicalToothSvg
              toothNum={toothNum}
              isSelected={false}
              prostheticGumMode={true}
              prostheticEndCap={showProstheticEndCap}
              tightViewBox={true}
              className="w-full h-full"
            />
          ) : (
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
                (t) => getTreatmentCategory(t).key === "soin"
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
              className={
                isAdultMode
                  ? "w-full h-full"
                  : "w-full h-full max-w-[48px] sm:max-w-[58px]"
              }
            />
          )}
        </div>

        {!isUpper && (
          isTotalProtheseTooth ? (
            <span className="h-[10px] sm:h-3 leading-none" aria-hidden="true" />
          ) : (
            <span
              className={`pointer-events-none font-mono text-[10px] sm:text-xs font-black leading-none ${
                isSelected
                  ? "text-blue-700 font-extrabold"
                  : isAbsent
                  ? "text-slate-400"
                  : isExtracted && extractionType === "chirurgicale"
                  ? "text-[#9F1239]"
                  : hasTreatments
                  ? dominantCategory?.key === "autre"
                    ? "text-slate-700"
                    : dominantCategory?.textClass
                  : isCarie
                  ? "text-slate-900"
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

  const renderMobileTopToothBadge = (
    toothNum: string,
    isUnfinishedSoin: boolean,
    onOpenTooth?: () => void
  ) => {
    const badgeBgClass = isUnfinishedSoin ? "bg-[#854d0e]" : "bg-[#1e3a8a]";
    const badgeSubTextClass = isUnfinishedSoin
      ? "text-amber-200"
      : "text-sky-200";
    const badgeNumTextClass = isUnfinishedSoin
      ? "text-[#854d0e]"
      : "text-[#1e3a8a]";

    const content = (
      <>
        <span
          className={`text-[10px] font-extrabold ${badgeSubTextClass} tracking-wider uppercase`}
        >
          {l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"}
        </span>
        <span
          className={`px-1.5 py-0.5 rounded-md bg-white ${badgeNumTextClass} font-black font-stylish-numbers text-xs leading-none shadow-2xs`}
        >
          {toothNum}
        </span>
      </>
    );

    if (onOpenTooth) {
      return (
        <button
          type="button"
          onClick={onOpenTooth}
          title={`Ouvrir la dent ${toothNum}`}
          aria-label={`Ouvrir la dent ${toothNum}`}
          className={`md:hidden inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl ${badgeBgClass} text-white shadow-md ring-1 ring-white/60 transition-all cursor-pointer active:scale-95 shrink-0`}
        >
          {content}
        </button>
      );
    }

    return (
      <span
        className={`md:hidden inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl ${badgeBgClass} text-white shadow-md ring-1 ring-white/60 transition-colors shrink-0`}
      >
        {content}
      </span>
    );
  };

  const renderToothTreatmentsTable = (
    toothNum: string,
    toothTreatmentsList: Treatment[],
    embedded = false,
    readOnly = false,
    tableGroupId?: string
  ) => {
    const toothCreditSummary = getPatientCreditSummary(toothTreatmentsList);
    const groupRemainingByTxId = new Map<string, number>();

    toothCreditSummary.groups.forEach((group) => {
      let groupCreditLeft = group.credit;
      const clinicalRows = group.items.filter((item) => !isVersementTreatment(item));
      clinicalRows.forEach((item, idx) => {
        if (groupCreditLeft <= 0) {
          groupRemainingByTxId.set(String(item.id), 0);
          return;
        }
        const itemPrice = Number(item.price ?? 0) || (idx === 0 ? Number(item.globalEstimatedPrice || 0) : 0);
        const itemPaid = Number(item.paid ?? 0);
        const itemRawRest = Math.max(0, itemPrice - itemPaid);
        if (idx === clinicalRows.length - 1) {
          groupRemainingByTxId.set(String(item.id), groupCreditLeft);
          groupCreditLeft = 0;
        } else {
          const assigned = Math.min(groupCreditLeft, itemRawRest > 0 ? itemRawRest : groupCreditLeft);
          groupRemainingByTxId.set(String(item.id), assigned);
          groupCreditLeft -= assigned;
        }
      });
    });

    const computedRows = toothTreatmentsList.map((t) => {
      const isVers = isVersementTreatment(t);
      const priceVal = Number(t.price ?? 0);
      const paidVal = isVers
        ? Number(t.paid ?? t.price ?? 0)
        : Number(t.paid ?? 0);
      if (isVers) {
        return { t, isVers, priceVal, paidVal, restVal: 0 };
      }
      const restVal = groupRemainingByTxId.get(String(t.id)) ?? 0;
      return { t, isVers, priceVal, paidVal, restVal };
    });
    const latestClinicalRowIndex = computedRows.findIndex((r) => !r.isVers);

    const rawPriceSum = toothTreatmentsList.reduce(
      (sum, t) => sum + Number(t.price ?? 0),
      0
    );
    const hasExplicitToothBudget = toothTreatmentsList.some(
      (t) => !isVersementTreatment(t) && Number(t.globalEstimatedPrice || 0) > 0
    );
    const totalPriceSum = hasExplicitToothBudget
      ? toothCreditSummary.totalPrice
      : Math.max(rawPriceSum, toothCreditSummary.totalPrice);
    const totalPaidSum = toothCreditSummary.totalPaid;
    const totalRest = toothCreditSummary.totalCredit;

    const inlinePriceCellKey = `${embedded ? "emb" : "main"}:${toothNum}`;
    const isEditingGroupPrice =
      !readOnly &&
      Boolean(onUpdateTreatment) &&
      editingTotalPriceKey === inlinePriceCellKey;
    const isEditingAnyPaidInGroup =
      !readOnly &&
      Boolean(onUpdateTreatment) &&
      editingPaidTxId !== null &&
      toothTreatmentsList.some((item) => String(item.id) === editingPaidTxId);

    const livePreviewSummary = isEditingAnyPaidInGroup
      ? getPatientCreditSummary(
          toothTreatmentsList.map((item) => {
            if (String(item.id) !== editingPaidTxId) return item;
            const draftPaid = parseInlineAmountDraft(editingPaidDraft);
            const itemIsVers = isVersementTreatment(item);
            return {
              ...item,
              paid: draftPaid,
              ...(itemIsVers ? { price: draftPaid } : {}),
            };
          })
        )
      : null;

    const displayedTotalPriceSum = isEditingGroupPrice
      ? parseInlineAmountDraft(editingTotalPriceDraft)
      : totalPriceSum;
    const displayedPaidSum = livePreviewSummary
      ? livePreviewSummary.totalPaid
      : totalPaidSum;
    const displayedRest = computeLiveInlineReste({
      savedRest: totalRest,
      savedPaidSum: totalPaidSum,
      isEditingTotalPrice: isEditingGroupPrice,
      totalPriceDraft: editingTotalPriceDraft,
      isEditingAnyPaid: isEditingAnyPaidInGroup,
      previewCredit: livePreviewSummary?.totalCredit,
    });

    const hasOnlyFreeClinicalRows =
      totalPriceSum === 0 &&
      computedRows.some((r) => !r.isVers && Boolean(r.t.isFree)) &&
      computedRows.every((r) => r.isVers || (Boolean(r.t.isFree) && r.priceVal === 0));
    const shouldShowTotalRow =
      computedRows.length > 1 || totalRest > 0 || totalPriceSum !== rawPriceSum;

    const isGeneralGroup = toothNum === "__GENERAL__";
    const hasSoin =
      !isGeneralGroup &&
      toothTreatmentsList.some((t) => getTreatmentCategory(t).key === "soin");
    const isUnfinishedSoin = hasSoin && toothStates[toothNum] !== "termine";

    const headerBgClass = isUnfinishedSoin ? "bg-[#fde047]" : "bg-[#cfe2ed]";
    const headerTextClass = isUnfinishedSoin ? "text-[#0d0d0e]" : "text-[#0e4a5f]";
    const headerBorderClass = isUnfinishedSoin ? "border-[#eab308]" : "border-[#9bbcd0]";
    const cellBorderClass = isUnfinishedSoin ? "border-[#e5c95c]" : "border-[#cbd5e1]";
    const badgeBgClass = isUnfinishedSoin ? "bg-[#854d0e]" : "bg-[#3d6073]";
    const badgeSubTextClass = isUnfinishedSoin ? "text-amber-200" : "text-slate-100";
    const badgeNumTextClass = isUnfinishedSoin ? "text-[#854d0e]" : "text-[#1d546b]";

    const cellSideBorder = isRtl ? "border-l" : "border-r";

    return (
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className={`w-full max-w-full ${
          isUnfinishedSoin ? "bg-yellow-50/20" : "bg-white"
        } ${
          embedded
            ? ""
            : `rounded-2xl border ${
                isUnfinishedSoin ? "border-[#eab308]" : "border-[#9bbcd0]"
              } shadow-2xs`
        }`}
      >
        {/* Vue Mobile : Cartes empilées style suivi ODF (sans défilement horizontal) */}
        <div className="md:hidden flex flex-col">
          {/* En-tête de la carte dent (sur mobile, le badge DENT est déplacé à gauche de PHOTO) */}
          {(isGeneralGroup || hasSoin) && (
            <div
              className={`px-3.5 py-2.5 ${headerBgClass} border-b ${
                isUnfinishedSoin ? "border-[#eab308]" : "border-[#9bbcd0]"
              } flex items-center ${isGeneralGroup ? "justify-between" : "justify-end"} gap-2`}
            >
              {isGeneralGroup && (
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-lg ${badgeBgClass} text-white font-black text-xs tracking-wide shadow-sm ring-1 ring-white/60 transition-colors`}
                >
                  {l === "ar" ? "عام" : l === "en" ? "General" : "Générale"}
                </span>
              )}

              {hasSoin && (() => {
                const isToothTermine = toothStates[toothNum] === "termine";
                const isTermineReminderActive = Boolean(termineReminderTeeth[toothNum]) && !isToothTermine;
                return (
                  <span
                    aria-label={
                      isToothTermine
                        ? (l === "ar" ? `السن #${toothNum}: العلاج مكتمل` : l === "en" ? `Tooth #${toothNum}: Completed` : `Dent #${toothNum} : Acte terminé`)
                        : (l === "ar" ? `السن #${toothNum}: قيد العلاج` : l === "en" ? `Tooth #${toothNum}: In progress` : `Dent #${toothNum} : Terminer l'acte`)
                    }
                    className={`relative inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border shrink-0 select-none pointer-events-none ${
                      isToothTermine
                        ? "font-bold bg-[#ecf7f2] border-[#8ecfb3] text-[#0f6b4b] shadow-2xs"
                        : isTermineReminderActive
                        ? "font-black bg-amber-400 border-amber-600 text-slate-950 ring-2 ring-amber-400/70 shadow-lg shadow-amber-500/30 animate-termine-reminder"
                        : "font-bold bg-white/95 border-slate-300/90 text-slate-800 shadow-xs"
                    }`}
                  >
                    <CheckCircle2
                      size={13}
                      className={`relative shrink-0 ${
                        isToothTermine
                          ? "text-emerald-600"
                          : isTermineReminderActive
                          ? "text-slate-950"
                          : "text-slate-500"
                      }`}
                    />
                    <span className="relative">
                      {isToothTermine
                        ? (l === "ar" ? "العلاج مكتمل" : l === "en" ? "Completed" : "Acte terminé")
                        : (l === "ar" ? "إنهاء العلاج" : l === "en" ? "Complete" : "Terminer l'acte")}
                    </span>
                  </span>
                );
              })()}
            </div>
          )}

          {/* Cartes des actes */}
          <div className={`divide-y ${isUnfinishedSoin ? "divide-amber-300/80" : "divide-slate-300/80"}`}>
            {computedRows.map(({ t, isVers, priceVal, paidVal }, idx) => {
              const category = getTreatmentCategory(t);
              const actName = isVers
                ? t.acte_realise || (l === "ar" ? "دفعة رصيد" : l === "en" ? "Credit payment" : "Versement de crédit")
                : t.acte_realise ||
                  t.type ||
                  t.description ||
                  t.motif ||
                  (l === "ar" ? "علاج الأسنان" : l === "en" ? "Dental Care" : "Soin dentaire");
              const rawObs = (
                t.observation ||
                t.observations ||
                t.note ||
                ""
              ).trim();
              const matchedCreditSource = isVers
                ? toothTreatmentsList.find(
                    (cand) =>
                      !isVersementTreatment(cand) &&
                      ((t.groupId &&
                        (cand.groupId === t.groupId ||
                          cand.id === t.groupId)) ||
                        Math.max(
                          0,
                          Number(cand.price ?? 0) - Number(cand.paid ?? 0)
                        ) > 0)
                  ) ||
                  toothTreatmentsList.find(
                    (cand) => !isVersementTreatment(cand)
                  )
                : undefined;
              const observationText =
                rawObs ||
                (isVers && matchedCreditSource
                  ? formatCreditDelay(matchedCreditSource.date, t.date, l)
                  : "");

              const hasObs = Boolean(observationText && observationText !== "—");
              const displayAmount = isVers
                ? paidVal
                : priceVal > 0
                ? priceVal
                : paidVal;

              return (
                <div
                  key={`${t.id || "tooth-treatment-mobile"}-${idx}`}
                  onClick={readOnly ? undefined : () => setSelectedTreatmentForEdit(t)}
                  className={`flex items-stretch ${
                    readOnly ? "select-text" : "cursor-pointer transition-colors active:bg-blue-50/80 select-none"
                  } ${
                    isVers
                      ? "bg-emerald-50/45"
                      : isUnfinishedSoin
                      ? "bg-yellow-50/25"
                      : "bg-white"
                  }`}
                >
                  <div className="flex-1 min-w-0 px-3.5 py-2.5 flex flex-col justify-center space-y-1.5">
                    <div className="flex items-start min-w-0">
                      <span
                        className={`text-[14px] leading-snug font-bold ${
                          isVers ? "text-emerald-800" : "text-slate-900"
                        }`}
                      >
                        {actName}
                      </span>
                    </div>

                    {hasObs && (
                      <p className="text-xs text-slate-600 font-medium leading-relaxed line-clamp-2">
                        {observationText}
                      </p>
                    )}

                    {t.prochainRdv &&
                      t.prochainRdv.trim() &&
                      (latestClinicalRowIndex === -1 || idx <= latestClinicalRowIndex) && (
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                          <Calendar size={11} className="shrink-0" />
                          <span>Prochain RDV : {t.prochainRdv.trim()}</span>
                        </span>
                      </div>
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

                  <div
                    className={`shrink-0 px-2.5 py-2 border-s flex flex-col items-center justify-center gap-0.5 ${
                      isVers
                        ? "bg-emerald-50/80 border-emerald-200/80"
                        : isUnfinishedSoin
                        ? "bg-amber-50/75 border-amber-200/80"
                        : "bg-slate-100 border-slate-200/90"
                    }`}
                  >
                    <span className="text-[11px] font-mono font-bold text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDisplayDate(t.date, l)}
                    </span>

                    {displayAmount > 0 ? (
                      <span className="text-xs font-mono font-black tabular-nums whitespace-nowrap text-emerald-700">
                        {`${displayAmount.toLocaleString("fr-FR")} ${currency}`}
                      </span>
                    ) : !isVers && Boolean(t.isFree) && priceVal === 0 ? (
                      <span className="text-xs font-black whitespace-nowrap text-emerald-700">
                        Gratuit
                      </span>
                    ) : !isVers ? (
                      <span className="text-xs font-mono font-black tabular-nums whitespace-nowrap text-slate-600">
                        {`0 ${currency}`}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Vue Desktop : Tableau complet */}
        <div className="hidden md:block overflow-x-auto w-full max-w-full">
        <table className={`w-full ${isRtl ? "text-right" : "text-left"} border-collapse text-xs`}>
          <thead>
            <tr
              className={`${headerBgClass} border-b ${
                isUnfinishedSoin ? "border-[#eab308]" : "border-[#9bbcd0]"
              } text-[11px] font-black ${headerTextClass} uppercase tracking-wider transition-colors`}
            >
              {!isGeneralGroup && (
                <th className={`py-3 px-3 text-center w-[64px] whitespace-nowrap ${headerBgClass} ${headerTextClass} ${cellSideBorder} ${headerBorderClass} transition-colors`}>
                  Dent
                </th>
              )}
              <th className={`${isGeneralGroup ? "py-2.5" : "py-3"} px-3.5 sm:px-4 ${headerBgClass} ${headerTextClass} ${cellSideBorder} ${headerBorderClass} transition-colors`}>
                {isGeneralGroup ? (
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-lg ${badgeBgClass} text-white font-black text-xs tracking-wide shadow-sm ring-1 ring-white/60 transition-colors`}
                  >
                    {l === "ar" ? "عام" : l === "en" ? "General" : "Générale"}
                  </span>
                ) : (
                  "Action"
                )}
              </th>
              <th className={`py-3 px-3.5 sm:px-4 ${headerBgClass} ${headerTextClass} ${cellSideBorder} ${headerBorderClass} transition-colors`}>
                {l === "ar" ? "ملاحظة" : l === "en" ? "Observation" : "Observation"}
              </th>
              <th className={`py-3 px-3.5 sm:px-4 ${headerBgClass} ${headerTextClass} ${cellSideBorder} ${headerBorderClass} transition-colors`}>
                {l === "ar" ? "التاريخ" : l === "en" ? "Date" : "Date"}
              </th>
              <th className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} ${headerBgClass} ${headerTextClass} ${cellSideBorder} ${headerBorderClass} transition-colors`}>
                {l === "ar" ? "المبلغ الإجمالي" : l === "en" ? "Total Price" : "Prix total"}
              </th>
              <th className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} ${headerBgClass} ${headerTextClass} transition-colors ${cellSideBorder} ${headerBorderClass}`}>
                {l === "ar" ? "المبلغ المدفوع" : l === "en" ? "Amount Paid" : "Prix payé"}
              </th>
              <th className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} ${headerBgClass} ${headerTextClass} transition-colors`}>
                {l === "ar" ? "المتبقي" : l === "en" ? "Remaining" : "Reste"}
              </th>
            </tr>
          </thead>
          <tbody className={`divide-y ${isUnfinishedSoin ? "divide-amber-200/80" : "divide-slate-200"} font-medium`}>
            {computedRows.map(({ t, isVers, priceVal, paidVal, restVal }, idx) => {
              const category = getTreatmentCategory(t);
              const actName = isVers
                ? t.acte_realise || (l === "ar" ? "دفعة رصيد" : l === "en" ? "Credit payment" : "Versement de crédit")
                : t.acte_realise ||
                  t.type ||
                  t.description ||
                  t.motif ||
                  (l === "ar" ? "علاج الأسنان" : l === "en" ? "Dental Care" : "Soin dentaire");
              const rawObs = (
                t.observation ||
                t.observations ||
                t.note ||
                ""
              ).trim();
              const matchedCreditSource = isVers
                ? toothTreatmentsList.find(
                    (cand) =>
                      !isVersementTreatment(cand) &&
                      ((t.groupId &&
                        (cand.groupId === t.groupId ||
                          cand.id === t.groupId)) ||
                        Math.max(
                          0,
                          Number(cand.price ?? 0) - Number(cand.paid ?? 0)
                        ) > 0)
                  ) ||
                  toothTreatmentsList.find(
                    (cand) => !isVersementTreatment(cand)
                  )
                : undefined;
              const observationText =
                rawObs ||
                (isVers && matchedCreditSource
                  ? formatCreditDelay(matchedCreditSource.date, t.date, l)
                  : "—");

              return (
                <tr
                  key={`${t.id || "tooth-treatment"}-${idx}`}
                  onClick={readOnly ? undefined : () => setSelectedTreatmentForEdit(t)}
                  className={`${
                    isVers
                      ? readOnly
                        ? "bg-emerald-50/45"
                        : "bg-emerald-50/45 hover:bg-emerald-100/65"
                      : isUnfinishedSoin
                      ? readOnly
                        ? "bg-yellow-50/35"
                        : "bg-yellow-50/35 hover:bg-yellow-100/75"
                      : readOnly
                      ? ""
                      : "hover:bg-blue-100/70"
                  } ${readOnly ? "select-text" : "cursor-pointer transition-colors group/row select-none"}`}
                  title={
                    readOnly
                      ? undefined
                      : l === "ar"
                      ? "انقر لتعديل هذا العلاج (الإجراء، الملاحظة، التاريخ، السعر)"
                      : l === "en"
                      ? "Click to edit this treatment (procedure, note, date, price)"
                      : "Cliquez pour modifier cet acte (acte, motif, observation, date, prix)"
                  }
                >
                  {!isGeneralGroup && idx === 0 && (() => {
                    const toothCellKey = `${embedded ? "emb" : "main"}:${toothNum}:${tableGroupId || String(t.groupId || t.id || "")}`;
                    const canInlineEditTooth =
                      !readOnly && Boolean(onUpdateTreatment) && isValidFdiToothNumber(toothNum);
                    const isEditingThisTooth =
                      canInlineEditTooth && editingToothKey === toothCellKey;

                    return (
                      <td
                        rowSpan={computedRows.length}
                        onClick={
                          canInlineEditTooth
                            ? (e) => {
                                e.stopPropagation();
                                if (!isEditingThisTooth) {
                                  inlineToothSkipBlurRef.current = false;
                                  setEditingToothKey(toothCellKey);
                                  setEditingToothDraft(toothNum);
                                }
                              }
                            : computedRows.length > 1
                            ? (e) => e.stopPropagation()
                            : undefined
                        }
                        title={
                          canInlineEditTooth
                            ? "Cliquez pour modifier le numéro de dent (toutes les séances)"
                            : undefined
                        }
                        className={`py-3 px-3 text-center align-middle whitespace-nowrap ${cellSideBorder} ${cellBorderClass} ${
                          isUnfinishedSoin ? "bg-yellow-50/40" : "bg-slate-50/60"
                        } ${
                          canInlineEditTooth
                            ? "cursor-pointer hover:bg-sky-50/80 transition-colors"
                            : ""
                        }`}
                      >
                        {isEditingThisTooth ? (
                          <input
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            autoFocus
                            maxLength={2}
                            value={editingToothDraft}
                            onClick={(e) => e.stopPropagation()}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const clean = e.target.value.replace(/[^\d]/g, "").slice(0, 2);
                              setEditingToothDraft(clean);
                            }}
                            onBlur={() => {
                              if (inlineToothSkipBlurRef.current) {
                                inlineToothSkipBlurRef.current = false;
                                return;
                              }
                              void handleCommitInlineToothEdit(toothNum, toothTreatmentsList);
                            }}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === "Escape") {
                                e.preventDefault();
                                inlineToothSkipBlurRef.current = true;
                                handleCancelInlineToothEdit();
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                inlineToothSkipBlurRef.current = true;
                                void handleCommitInlineToothEdit(toothNum, toothTreatmentsList);
                              }
                            }}
                            disabled={isSavingInlineTooth}
                            placeholder={toothNum}
                            aria-label="Modifier le numéro de dent"
                            className="w-[46px] rounded-lg border border-sky-500 bg-white px-1.5 py-1 text-center font-stylish-numbers text-sm font-black text-slate-900 shadow-inner outline-none focus:ring-2 focus:ring-sky-500/30 tabular-nums"
                          />
                        ) : (
                          <span
                            className={`inline-flex items-center justify-center min-w-[34px] px-2 py-1 rounded-lg font-black font-stylish-numbers text-sm leading-none ${
                              isUnfinishedSoin
                                ? "bg-amber-100 text-[#854d0e] border border-amber-300/80"
                                : genderPalette.odontogramToothBadgeClass
                            }`}
                          >
                            {toothNum}
                          </span>
                        )}
                      </td>
                    );
                  })()}
                  <td className={`py-3 px-3.5 sm:px-4 text-slate-900 font-bold ${cellSideBorder} ${cellBorderClass}`}>
                    <div className="flex items-center">
                      <span
                        className={`text-[15px] [font-family:system-ui] font-bold transition-colors ${
                          isVers
                            ? readOnly
                              ? "text-emerald-800"
                              : "text-emerald-800 group-hover/row:text-emerald-950"
                            : readOnly
                            ? ""
                            : isUnfinishedSoin
                            ? "group-hover/row:text-amber-900"
                            : "group-hover/row:text-blue-700"
                        }`}
                      >
                        {actName}
                      </span>
                    </div>
                    {t.prochainRdv &&
                      t.prochainRdv.trim() &&
                      (latestClinicalRowIndex === -1 || idx <= latestClinicalRowIndex) && (
                      <div className="mt-1">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                          <Calendar size={11} className="shrink-0" />
                          <span>Prochain RDV : {t.prochainRdv.trim()}</span>
                        </span>
                      </div>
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
                        <div className="mt-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                            <Stethoscope size={11} className="shrink-0" />
                            <span>Réalisé par {otherDoc}</span>
                          </span>
                        </div>
                      ) : null;
                    })()}
                  </td>

                  <td
                    onClick={
                      readOnly || !onUpdateTreatment
                        ? undefined
                        : (e) => {
                            e.stopPropagation();
                            if (editingObsTxId !== String(t.id)) {
                              inlineObsSkipBlurRef.current = false;
                              setEditingObsTxId(String(t.id));
                              setEditingObsDraft(rawObs);
                            }
                          }
                    }
                    title={
                      readOnly || !onUpdateTreatment
                        ? observationText
                        : "Cliquez pour modifier l'observation"
                    }
                    className={`py-3 px-3.5 sm:px-4 text-slate-600 max-w-xs ${cellSideBorder} ${cellBorderClass} ${
                      readOnly || !onUpdateTreatment
                        ? ""
                        : "cursor-text hover:bg-white/75 transition-colors"
                    }`}
                  >
                    {editingObsTxId === String(t.id) && !readOnly && onUpdateTreatment ? (
                      <textarea
                        rows={2}
                        autoFocus
                        value={editingObsDraft}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setEditingObsDraft(e.target.value)}
                        onBlur={() => {
                          if (inlineObsSkipBlurRef.current) {
                            inlineObsSkipBlurRef.current = false;
                            return;
                          }
                          void handleCommitInlineObsEdit(t, rawObs);
                        }}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === "Escape") {
                            e.preventDefault();
                            inlineObsSkipBlurRef.current = true;
                            handleCancelInlineObsEdit();
                          } else if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            inlineObsSkipBlurRef.current = true;
                            void handleCommitInlineObsEdit(t, rawObs);
                          }
                        }}
                        disabled={isSavingInlineObs}
                        placeholder="Ajouter une observation..."
                        aria-label="Modifier l'observation"
                        className="w-full min-w-[140px] rounded-lg border border-sky-400 bg-white px-2 py-1 text-xs font-medium text-slate-800 shadow-inner outline-none focus:ring-2 focus:ring-sky-500/30 resize-none"
                      />
                    ) : (
                      <span
                        className={`line-clamp-2 ${
                          !readOnly && onUpdateTreatment
                            ? "border-b border-dashed border-transparent hover:border-slate-400"
                            : ""
                        }`}
                        title={observationText}
                      >
                        {observationText}
                      </span>
                    )}
                  </td>

                  {(() => {
                    const dateCellKey = String(t.id);
                    const canInlineEditDate = !readOnly && Boolean(onUpdateTreatment);
                    const isEditingThisDate =
                      canInlineEditDate && editingDateTxId === dateCellKey;

                    return (
                      <td
                        onClick={
                          canInlineEditDate
                            ? (e) => {
                                e.stopPropagation();
                                if (!isEditingThisDate) {
                                  inlineDateSkipBlurRef.current = false;
                                  setEditingDateTxId(dateCellKey);
                                  setEditingDateDraft(toEditableDateInput(t.date));
                                }
                              }
                            : undefined
                        }
                        title={
                          canInlineEditDate
                            ? "Cliquez pour modifier la date (JJ/MM/AAAA)"
                            : undefined
                        }
                        className={`py-3 px-3.5 sm:px-4 text-slate-600 whitespace-nowrap font-mono text-[11px] ${cellSideBorder} ${cellBorderClass} ${
                          canInlineEditDate
                            ? "cursor-text hover:bg-sky-50/75 transition-colors"
                            : ""
                        }`}
                      >
                        {isEditingThisDate ? (
                          <input
                            type="text"
                            inputMode="numeric"
                            dir="ltr"
                            autoFocus
                            maxLength={10}
                            value={editingDateDraft}
                            onClick={(e) => e.stopPropagation()}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) => {
                              const nextRaw = e.target.value;
                              const isDeleting = nextRaw.length < editingDateDraft.length;
                              setEditingDateDraft(formatDateMaskInput(nextRaw, isDeleting));
                            }}
                            onBlur={() => {
                              if (inlineDateSkipBlurRef.current) {
                                inlineDateSkipBlurRef.current = false;
                                return;
                              }
                              void handleCommitInlineDateEdit(t);
                            }}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === "Escape") {
                                e.preventDefault();
                                inlineDateSkipBlurRef.current = true;
                                handleCancelInlineDateEdit();
                              } else if (e.key === "Enter") {
                                e.preventDefault();
                                inlineDateSkipBlurRef.current = true;
                                void handleCommitInlineDateEdit(t);
                              }
                            }}
                            disabled={isSavingInlineDate}
                            placeholder="JJ/MM/AAAA"
                            aria-label="Modifier la date"
                            className="w-[96px] rounded-lg border border-sky-400 bg-white px-2 py-1 text-center font-mono text-[11px] font-bold text-slate-800 shadow-inner outline-none focus:ring-2 focus:ring-sky-500/30 tabular-nums"
                          />
                        ) : (
                          <span
                            className={
                              canInlineEditDate
                                ? "border-b border-dashed border-transparent hover:border-slate-400"
                                : ""
                            }
                          >
                            {formatDisplayDate(t.date, l)}
                          </span>
                        )}
                      </td>
                    );
                  })()}

                  {idx === 0 && (() => {
                    const priceCellKey = `${embedded ? "emb" : "main"}:${toothNum}`;
                    const isAllVersements =
                      totalPriceSum === 0 && computedRows.every((r) => r.isVers);
                    const canInlineEditPrice =
                      !readOnly && Boolean(onUpdateTreatment) && !isAllVersements;
                    const isEditingThisPrice =
                      canInlineEditPrice && editingTotalPriceKey === priceCellKey;

                    return (
                      <td
                        rowSpan={computedRows.length}
                        onClick={
                          canInlineEditPrice
                            ? (e) => {
                                e.stopPropagation();
                                if (!isEditingThisPrice) {
                                  inlinePriceSkipBlurRef.current = false;
                                  setEditingTotalPriceKey(priceCellKey);
                                  setEditingTotalPriceDraft(
                                    totalPriceSum > 0 ? String(Math.round(totalPriceSum)) : ""
                                  );
                                }
                              }
                            : computedRows.length > 1
                            ? (e) => e.stopPropagation()
                            : undefined
                        }
                        title={
                          canInlineEditPrice
                            ? "Cliquez pour modifier le prix total"
                            : undefined
                        }
                        className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} align-middle font-bold whitespace-nowrap ${
                          computedRows.length > 1
                            ? isUnfinishedSoin
                              ? "bg-yellow-50/40"
                              : "bg-slate-50/60"
                            : ""
                        } ${
                          canInlineEditPrice
                            ? "cursor-text hover:bg-sky-50/80 transition-colors"
                            : ""
                        } ${
                          hasOnlyFreeClinicalRows
                            ? "text-emerald-700"
                            : "text-slate-900 font-mono"
                        } ${cellSideBorder} ${cellBorderClass}`}
                      >
                        {isEditingThisPrice ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center justify-end gap-1 rounded-lg border border-sky-400 bg-white px-2 py-1 shadow-inner focus-within:ring-2 focus-within:ring-sky-500/30"
                          >
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              autoFocus
                              value={editingTotalPriceDraft}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => {
                                const clean = e.target.value.replace(/[^\d]/g, "");
                                setEditingTotalPriceDraft(clean);
                              }}
                              onBlur={() => {
                                if (inlinePriceSkipBlurRef.current) {
                                  inlinePriceSkipBlurRef.current = false;
                                  return;
                                }
                                void handleCommitInlineTotalPriceEdit(
                                  toothTreatmentsList,
                                  totalPriceSum,
                                  toothCreditSummary.groups
                                );
                              }}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                                if (e.key === "Escape") {
                                  e.preventDefault();
                                  inlinePriceSkipBlurRef.current = true;
                                  handleCancelInlineTotalPriceEdit();
                                } else if (e.key === "Enter") {
                                  e.preventDefault();
                                  inlinePriceSkipBlurRef.current = true;
                                  void handleCommitInlineTotalPriceEdit(
                                    toothTreatmentsList,
                                    totalPriceSum,
                                    toothCreditSummary.groups
                                  );
                                }
                              }}
                              disabled={isSavingInlinePrice}
                              placeholder="0"
                              aria-label="Modifier le prix total"
                              className="w-20 bg-transparent text-right font-mono text-xs font-bold text-slate-900 outline-none tabular-nums"
                            />
                            <span className="text-[11px] font-bold text-slate-500 select-none">
                              {currency}
                            </span>
                          </div>
                        ) : isAllVersements ? (
                          "—"
                        ) : hasOnlyFreeClinicalRows ? (
                          <span className={canInlineEditPrice ? "border-b border-dashed border-transparent hover:border-emerald-500" : ""}>
                            Gratuit
                          </span>
                        ) : (
                          <span className={canInlineEditPrice ? "border-b border-dashed border-transparent hover:border-slate-400" : ""}>
                            {totalPriceSum.toLocaleString("fr-FR")} {currency}
                          </span>
                        )}
                      </td>
                    );
                  })()}

                  {(() => {
                    const paidCellKey = String(t.id);
                    const canInlineEditPaid = !readOnly && Boolean(onUpdateTreatment);
                    const isEditingThisPaid =
                      canInlineEditPaid && editingPaidTxId === paidCellKey;

                    return (
                      <td
                        onClick={
                          canInlineEditPaid
                            ? (e) => {
                                e.stopPropagation();
                                if (!isEditingThisPaid) {
                                  inlinePaidSkipBlurRef.current = false;
                                  setEditingPaidTxId(paidCellKey);
                                  setEditingPaidDraft(
                                    paidVal > 0 ? String(Math.round(paidVal)) : ""
                                  );
                                }
                              }
                            : undefined
                        }
                        title={
                          canInlineEditPaid
                            ? "Cliquez pour modifier le prix payé"
                            : undefined
                        }
                        className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-bold text-emerald-700 whitespace-nowrap font-mono ${cellSideBorder} ${cellBorderClass} ${
                          canInlineEditPaid
                            ? "cursor-text hover:bg-emerald-50/75 transition-colors"
                            : ""
                        }`}
                      >
                        {isEditingThisPaid ? (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center justify-end gap-1 rounded-lg border border-emerald-500 bg-white px-2 py-1 shadow-inner focus-within:ring-2 focus-within:ring-emerald-500/30"
                          >
                            <input
                              type="text"
                              inputMode="numeric"
                              dir="ltr"
                              autoFocus
                              value={editingPaidDraft}
                              onFocus={(e) => e.target.select()}
                              onChange={(e) => {
                                const clean = e.target.value.replace(/[^\d]/g, "");
                                setEditingPaidDraft(clean);
                              }}
                              onBlur={() => {
                                if (inlinePaidSkipBlurRef.current) {
                                  inlinePaidSkipBlurRef.current = false;
                                  return;
                                }
                                void handleCommitInlinePaidEdit(t, paidVal, isVers);
                              }}
                              onKeyDown={(e) => {
                                e.stopPropagation();
                                if (e.key === "Escape") {
                                  e.preventDefault();
                                  inlinePaidSkipBlurRef.current = true;
                                  handleCancelInlinePaidEdit();
                                } else if (e.key === "Enter") {
                                  e.preventDefault();
                                  inlinePaidSkipBlurRef.current = true;
                                  void handleCommitInlinePaidEdit(t, paidVal, isVers);
                                }
                              }}
                              disabled={isSavingInlinePaid}
                              placeholder="0"
                              aria-label="Modifier le prix payé"
                              className="w-20 bg-transparent text-right font-mono text-xs font-bold text-emerald-800 outline-none tabular-nums"
                            />
                            <span className="text-[11px] font-bold text-emerald-600 select-none">
                              {currency}
                            </span>
                          </div>
                        ) : (
                          <span
                            className={
                              canInlineEditPaid
                                ? "border-b border-dashed border-transparent hover:border-emerald-500"
                                : ""
                            }
                          >
                            {paidVal.toLocaleString("fr-FR")} {currency}
                          </span>
                        )}
                      </td>
                    );
                  })()}

                  {idx === 0 && (
                    <td
                      rowSpan={computedRows.length}
                      onClick={(e) => e.stopPropagation()}
                      title=""
                      className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} align-middle font-bold whitespace-nowrap font-mono cursor-default ${
                        computedRows.length > 1
                          ? isUnfinishedSoin
                            ? "bg-yellow-50/40"
                            : "bg-slate-50/60"
                          : ""
                      } ${
                        displayedRest > 0
                          ? isUnfinishedSoin
                            ? "text-fuchsia-500/85"
                            : "text-red-600 font-black"
                          : "text-slate-400"
                      }`}
                    >
                      {formatResteCellText(displayedRest, currency, {
                        isVersement: computedRows.every((r) => r.isVers),
                      })}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </div>
    );
  };

  const renderToothMediaActionButtons = (
    targetTooth: string,
    roundedClass = "rounded-[8px]"
  ) => {
    if (!targetTooth || targetTooth === "__GENERAL__") return null;
    return (
      <>
        <button
          type="button"
          data-testid="add-photo-tile"
          disabled={isUploadingPhoto}
          onClick={async () => {
            setNewPhotoTooth(targetTooth);
            pendingPhotoToothRef.current = targetTooth;
            const urls = await pickImagesForChannel(
              "photos",
              "Importer des photos cliniques",
              photoFileInputRef
            );
            if (urls && urls.length > 0) {
              await savePhotoDataUrls(urls, targetTooth);
            }
          }}
          title={`Ajouter des photos cliniques pour la dent #${targetTooth}`}
          aria-label="Ajouter une photo clinique"
          className={`inline-flex items-center justify-center gap-1.5 h-9 md:h-10 px-3 sm:px-3.5 ${roundedClass} border border-[#9bbcd0] hover:border-[#308bbe] bg-[#f4f9fc] hover:bg-[#e4f0f6] text-[#0e4a5f] text-[11px] sm:text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-60 select-none whitespace-nowrap shrink-0`}
        >
          {isUploadingPhoto ? (
            <Loader2 size={14} className="animate-spin shrink-0" />
          ) : (
            <Camera size={15} className="shrink-0 text-[#308bbe]" />
          )}
          <span>Photo</span>
        </button>

        <button
          type="button"
          data-testid="add-radio-tile"
          disabled={isUploadingRadio}
          onClick={async () => {
            setNewRadioTooth(targetTooth);
            pendingRadioToothRef.current = targetTooth;
            const urls = await pickImagesForChannel(
              "radios",
              "Importer des clichés radiologiques",
              radioFileInputRef
            );
            if (urls && urls.length > 0) {
              await saveRadioDataUrls(urls, targetTooth);
            }
          }}
          title={`Ajouter des examens radiologiques pour la dent #${targetTooth}`}
          aria-label="Ajouter une radiographie"
          className={`inline-flex items-center justify-center gap-1.5 h-9 md:h-10 px-3 sm:px-3.5 ${roundedClass} border border-[#9bbcd0] hover:border-[#308bbe] bg-[#f4f9fc] hover:bg-[#e4f0f6] text-[#0e4a5f] text-[11px] sm:text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-60 select-none whitespace-nowrap shrink-0`}
        >
          {isUploadingRadio ? (
            <Loader2 size={14} className="animate-spin shrink-0" />
          ) : (
            <Scan size={15} className="shrink-0 text-[#308bbe]" />
          )}
          <span>Radio</span>
        </button>
      </>
    );
  };

  const renderToothActionBar = (
    toothNum: string,
    toothTreatmentsList: Treatment[],
    embedded = false,
    targetGroupId?: string,
    readOnly = false
  ) => {
    const isGeneralGroup = toothNum === "__GENERAL__";
    const hasSoin =
      !isGeneralGroup &&
      toothTreatmentsList.some((t) => getTreatmentCategory(t).key === "soin");

    const isUnfinishedSoin = hasSoin && toothStates[toothNum] !== "termine";

    const toothCreditSummary = getPatientCreditSummary(toothTreatmentsList);
    const rawPriceSum = toothTreatmentsList.reduce(
      (sum, t) => sum + Number(t.price ?? 0),
      0
    );
    const hasExplicitToothBudget = toothTreatmentsList.some(
      (t) => !isVersementTreatment(t) && Number(t.globalEstimatedPrice || 0) > 0
    );
    const totalPriceSum = hasExplicitToothBudget
      ? toothCreditSummary.totalPrice
      : Math.max(rawPriceSum, toothCreditSummary.totalPrice);
    const totalPaidSum = toothCreditSummary.totalPaid;
    const totalRest = toothCreditSummary.totalCredit;

    const inlinePriceCellKey = `${embedded ? "emb" : "main"}:${toothNum}`;
    const isEditingGroupPrice =
      !readOnly &&
      Boolean(onUpdateTreatment) &&
      editingTotalPriceKey === inlinePriceCellKey;
    const isEditingAnyPaidInGroup =
      !readOnly &&
      Boolean(onUpdateTreatment) &&
      editingPaidTxId !== null &&
      toothTreatmentsList.some((item) => String(item.id) === editingPaidTxId);

    const livePreviewSummary = isEditingAnyPaidInGroup
      ? getPatientCreditSummary(
          toothTreatmentsList.map((item) => {
            if (String(item.id) !== editingPaidTxId) return item;
            const draftPaid = parseInlineAmountDraft(editingPaidDraft);
            const itemIsVers = isVersementTreatment(item);
            return {
              ...item,
              paid: draftPaid,
              ...(itemIsVers ? { price: draftPaid } : {}),
            };
          })
        )
      : null;

    const displayedTotalPriceSum = isEditingGroupPrice
      ? parseInlineAmountDraft(editingTotalPriceDraft)
      : totalPriceSum;
    const displayedPaidSum = livePreviewSummary
      ? livePreviewSummary.totalPaid
      : totalPaidSum;
    const displayedRest = computeLiveInlineReste({
      savedRest: totalRest,
      savedPaidSum: totalPaidSum,
      isEditingTotalPrice: isEditingGroupPrice,
      totalPriceDraft: editingTotalPriceDraft,
      isEditingAnyPaid: isEditingAnyPaidInGroup,
      previewCredit: livePreviewSummary?.totalCredit,
    });

    const shouldShowMobileTotal =
      toothTreatmentsList.length > 1 ||
      displayedRest > 0 ||
      totalPriceSum !== rawPriceSum;

    const showDesktopActionBar = readOnly ? hasSoin : Boolean(onAddActForTooth || hasSoin);

    if (!showDesktopActionBar && !shouldShowMobileTotal) {
      return null;
    }

    return (
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className={`w-full overflow-hidden ${!shouldShowMobileTotal ? "hidden md:block" : ""} ${
          embedded
            ? `border-t ${isUnfinishedSoin ? "border-[#e5c95c]" : "border-[#c0c7d3]"}`
            : `mt-2.5 rounded-2xl border ${
                isUnfinishedSoin ? "border-[#eab308]" : "border-[#c0c7d3]"
              } shadow-2xs`
        }`}
      >
        {showDesktopActionBar && (
        <div
          className={`w-full hidden md:flex ${
            isUnfinishedSoin ? "bg-yellow-50/35" : "bg-white"
          } px-3.5 sm:px-4 py-2.5 flex-wrap items-center gap-2 sm:gap-2.5 transition-colors`}
        >
        {!readOnly && onAddActForTooth && (
          <button
            type="button"
            onClick={() =>
              isGeneralGroup
                ? onAddActForTooth?.(
                    "",
                    "Autre acte général",
                    "",
                    targetGroupId ? { groupId: targetGroupId } : undefined
                  )
                : onAddActForTooth?.(
                    toothNum,
                    "Soin dentaire",
                    "",
                    targetGroupId ? { groupId: targetGroupId } : undefined
                  )
            }
            className="hidden md:flex flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 bg-[#3d6073] hover:bg-[#314e5e] text-white rounded-xl text-xs font-bold transition-all items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 shrink-0"
            title="Ajouter une nouvelle séance"
          >
            <Plus size={14} />
            <span>Nouvelle séance</span>
          </button>
        )}

        <div
          className={`hidden md:flex items-center gap-2 shrink-0 ${
            isRtl ? "md:mr-auto" : "md:ml-auto"
          }`}
        >
          {hasSoin && (() => {
            const isToothTermine = toothStates[toothNum] === "termine";
            const isTermineReminderActive = Boolean(termineReminderTeeth[toothNum]) && !isToothTermine;
            if (readOnly) {
              return (
                <span
                  className={`relative inline-flex items-center justify-center gap-1.5 h-[34px] px-3.5 rounded-xl text-xs border shrink-0 select-none pointer-events-none ${
                    isToothTermine
                      ? "font-bold bg-[#ecf7f2] border-[#8ecfb3] text-[#0f6b4b] shadow-2xs"
                      : "font-bold bg-amber-100 border-amber-300 text-amber-900 shadow-2xs"
                  }`}
                >
                  <CheckCircle2
                    size={14}
                    className={`relative shrink-0 ${
                      isToothTermine ? "text-emerald-600" : "text-amber-700"
                    }`}
                  />
                  <span className="relative">
                    {isToothTermine
                      ? (l === "ar" ? "العلاج مكتمل" : l === "en" ? "Completed" : "Acte terminé")
                      : (l === "ar" ? "قيد العلاج" : l === "en" ? "In progress" : "En cours")}
                  </span>
                </span>
              );
            }
            return (
              <button
                type="button"
                data-control-button="true"
                onClick={() => handleToggleToothTermine(toothNum)}
                aria-pressed={isToothTermine}
                className={`relative inline-flex items-center justify-center gap-1.5 h-[34px] px-3.5 rounded-xl text-xs border transition-all cursor-pointer active:scale-95 shrink-0 ${
                  isToothTermine
                    ? "font-bold bg-[#ecf7f2] hover:bg-[#dff1e9] border-[#8ecfb3] hover:border-[#6bbd99] text-[#0f6b4b] shadow-2xs"
                    : isTermineReminderActive
                    ? "font-black bg-amber-400 hover:bg-amber-500 border-amber-600 text-slate-950 ring-2 ring-amber-400/70 shadow-lg shadow-amber-500/30 animate-termine-reminder"
                    : "font-bold bg-slate-100 hover:bg-emerald-50 border-slate-300 hover:border-emerald-400 text-slate-700 hover:text-emerald-800 shadow-2xs"
                }`}
                title={
                  isToothTermine
                    ? (l === "ar" ? `السن #${toothNum}: العلاج مكتمل (انقر للإلغاء)` : l === "en" ? `Tooth #${toothNum}: Completed (click to undo)` : `Dent #${toothNum} : Acte terminé (cliquer pour annuler)`)
                    : (l === "ar" ? `تحديد علاج السن #${toothNum} كمكتمل` : l === "en" ? `Mark tooth #${toothNum} treatment as completed` : `Marquer le traitement de la dent #${toothNum} comme terminé`)
                }
              >
                {isTermineReminderActive && (
                  <span
                    className="pointer-events-none absolute -inset-1 rounded-xl border-2 border-amber-500 animate-ping opacity-65"
                    aria-hidden="true"
                  />
                )}
                <CheckCircle2
                  size={14}
                  className={`relative shrink-0 ${
                    isToothTermine
                      ? "text-emerald-600"
                      : isTermineReminderActive
                      ? "text-slate-950"
                      : "text-slate-500"
                  }`}
                />
                <span className="relative">
                  {isToothTermine
                    ? (l === "ar" ? "العلاج مكتمل" : l === "en" ? "Completed" : "Acte terminé")
                    : (l === "ar" ? "إنهاء العلاج" : l === "en" ? "Complete" : "Terminer l'acte")}
                </span>
              </button>
            );
          })()}
        </div>
        </div>
        )}

        {/* Pied récapitulatif Total en bas de la carte (Mobile uniquement) */}
        {shouldShowMobileTotal && (
        <div
          className={`md:hidden grid grid-cols-3 border-t divide-x ${isRtl ? "divide-x-reverse" : ""} ${
            isUnfinishedSoin
              ? "bg-amber-50/90 border-[#e5c95c] divide-amber-200/80"
              : "bg-[#e8eff9]/70 border-[#c0c7d3] divide-[#c0c7d3]/80"
          }`}
        >
          <div className="px-2 py-2 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-center min-w-0">
            <span className="text-[9.5px] font-bold uppercase tracking-wide text-slate-500">
              Total
            </span>
            <span className="text-[11.5px] font-mono font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
              {displayedTotalPriceSum.toLocaleString("fr-FR")} {currency}
            </span>
          </div>

          <div className="px-2 py-2 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-center min-w-0">
            <span className="text-[9.5px] font-bold uppercase tracking-wide text-slate-500">
              Payé
            </span>
            <span className="text-[11.5px] font-mono font-extrabold text-emerald-700 tabular-nums whitespace-nowrap">
              {displayedPaidSum.toLocaleString("fr-FR")} {currency}
            </span>
          </div>

          <div className="px-1.5 py-2 flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-center min-w-0">
            <span className="text-[9.5px] font-bold uppercase tracking-wide text-slate-500">
              Reste
            </span>
            <span
              className={`text-[11.5px] font-mono font-extrabold tabular-nums whitespace-nowrap ${
                displayedRest > 0
                  ? isUnfinishedSoin
                    ? "text-fuchsia-600"
                    : "text-red-600"
                  : "text-slate-500"
              }`}
            >
              {formatResteCellText(displayedRest, currency)}
            </span>
          </div>
        </div>
        )}
      </div>
    );
  };

  const renderToothMediaGrid = (
    toothPhotos: typeof clinicalPhotos,
    toothRadios: typeof radiologyList,
    gridClassName = "grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3",
    maxVisible?: number,
    readOnly = false,
    addTargetTooth?: string
  ) => {
    const toothGallery: LightboxMedia[] = [
      ...toothPhotos.map((photo) => ({
        url: photo.url,
        title:
          photo.category && photo.category !== "Clinique générale"
            ? `${l === "ar" ? "صورة سريرية" : l === "en" ? "Clinical photo" : "Photo clinique"} - ${photo.category}`
            : (l === "ar" ? "صورة سريرية" : l === "en" ? "Clinical photo" : "Photo clinique"),
        subtitle: photo.tooth
          ? `${l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"} #${photo.tooth}`
          : (l === "ar" ? "فحص عام" : l === "en" ? "General exam" : "Examen général"),
        date: photo.date,
        observation: photo.observation !== "—" ? photo.observation : undefined,
        id: photo.id,
        type: "photo",
        teeth: photo.tooth || undefined,
        rotation: getPhotoRotation(photo.id, photo.rotation),
      })),
      ...toothRadios
        .filter((item) => Boolean(item.imageUrl))
        .map((item) => {
          const mediaId = item.photoId || item.id;
          return {
            url: item.imageUrl!,
            title: `${l === "ar" ? "أشعة" : l === "en" ? "X-Ray" : "Radiographie"} - ${item.type}`,
            subtitle: `${l === "ar" ? "السن / المنطقة:" : l === "en" ? "Tooth / Region:" : "Dent(s) / Région :"} ${item.teeth}`,
            date: item.date,
            observation: item.observation !== "—" ? item.observation : undefined,
            id: mediaId,
            type: "radiology",
            teeth: item.teeth,
            rotation: getPhotoRotation(mediaId, item.photoRotation),
          };
        }),
    ];

    const visiblePhotos =
      typeof maxVisible === "number" && maxVisible > 0
        ? toothPhotos.slice(0, maxVisible)
        : toothPhotos;
    const remainingSlots =
      typeof maxVisible === "number" && maxVisible > 0
        ? Math.max(0, maxVisible - visiblePhotos.length)
        : toothRadios.length;
    const visibleRadios =
      typeof maxVisible === "number" && maxVisible > 0
        ? toothRadios.slice(0, remainingSlots)
        : toothRadios;
    const totalMediaCount = toothPhotos.length + toothRadios.length;
    const visibleMediaCount = visiblePhotos.length + visibleRadios.length;
    const hiddenCount = Math.max(0, totalMediaCount - visibleMediaCount);

    return (
      <div className={`grid ${gridClassName}`}>
        {visiblePhotos.map((photo, idx) => {
          const photoRot = getPhotoRotation(photo.id, photo.rotation);
          const isLastWithMore =
            hiddenCount > 0 && visibleRadios.length === 0 && idx === visiblePhotos.length - 1;
          return (
          <div
            key={`${photo.id || "photo"}-${idx}`}
            className={`group relative bg-slate-900 rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden ${
              readOnly ? "" : "hover:shadow-lg hover:border-emerald-400"
            } transition-all aspect-[4/3] flex flex-col`}
          >
            <div
              onClick={
                readOnly
                  ? undefined
                  : () =>
                      openLightboxWithItem(
                        {
                          url: photo.url,
                          title:
                            photo.category && photo.category !== "Clinique générale"
                              ? `${l === "ar" ? "صورة سريرية" : l === "en" ? "Clinical photo" : "Photo clinique"} - ${photo.category}`
                              : (l === "ar" ? "صورة سريرية" : l === "en" ? "Clinical photo" : "Photo clinique"),
                          subtitle: photo.tooth
                            ? `${l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"} #${photo.tooth}`
                            : (l === "ar" ? "فحص عام" : l === "en" ? "General exam" : "Examen général"),
                          date: photo.date,
                          observation: photo.observation !== "—" ? photo.observation : undefined,
                          id: photo.id,
                          type: "photo",
                          teeth: photo.tooth || undefined,
                          rotation: photoRot,
                        },
                        toothGallery
                      )
              }
              className={`relative w-full h-full bg-slate-100 overflow-hidden ${
                readOnly ? "pointer-events-none select-none" : "cursor-pointer"
              } flex items-center justify-center`}
            >
              <div className={`w-full h-full ${readOnly ? "" : "group-hover:scale-105 transition-transform duration-300"}`}>
                <img
                  src={photo.url}
                  alt={l === "ar" ? "صورة سريرية" : l === "en" ? "Clinical photo" : "Photo clinique"}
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
              {isLastWithMore && (
                <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 px-2 py-0.5 rounded-lg bg-slate-950/80 text-white text-[11px] font-black shadow-md border border-white/25">
                  +{hiddenCount}
                </span>
              )}
            </div>

            {!readOnly && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmDeleteDialog({
                    id: photo.id,
                    type: "photo",
                    label:
                      l === "ar"
                        ? `هذه الصورة (${photo.category})`
                        : l === "en"
                        ? `this photo (${photo.category})`
                        : `cette photo (${photo.category})`,
                  });
                }}
                className="absolute bottom-0 right-0 z-10 p-1 rounded-tl-md bg-slate-950/75 hover:bg-rose-600 text-rose-300 hover:text-white opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-150 cursor-pointer"
                title={l === "ar" ? "حذف الصورة" : l === "en" ? "Delete photo" : "Supprimer la photo"}
              >
                <Trash2 size={10} />
              </button>
            )}
          </div>
          );
        })}

        {visibleRadios.map((item, idx) => {
          const mediaId = item.photoId || item.id;
          const radioRot = getPhotoRotation(mediaId, item.photoRotation);
          const isLastWithMore = hiddenCount > 0 && idx === visibleRadios.length - 1;
          return (
          <div
            key={`${item.id || "radio"}-${idx}`}
            className={`group relative bg-slate-950 rounded-xl border border-slate-800 shadow-2xs overflow-hidden ${
              readOnly ? "" : "hover:shadow-lg hover:border-indigo-400"
            } transition-all aspect-[4/3] flex flex-col`}
          >
            <div
              onClick={
                readOnly
                  ? undefined
                  : () => {
                      if (item.imageUrl) {
                        openLightboxWithItem(
                          {
                            url: item.imageUrl,
                            title: `${l === "ar" ? "أشعة" : l === "en" ? "X-Ray" : "Radiographie"} - ${item.type}`,
                            subtitle: `${l === "ar" ? "السن / المنطقة:" : l === "en" ? "Tooth / Region:" : "Dent(s) / Région :"} ${item.teeth}`,
                            date: item.date,
                            observation: item.observation !== "—" ? item.observation : undefined,
                            id: mediaId,
                            type: "radiology",
                            teeth: item.teeth,
                            rotation: radioRot,
                          },
                          toothGallery
                        );
                      } else {
                        setNewRadioTooth(item.teeth);
                        setNewRadioType(item.type);
                        setIsAddRadioModalOpen(true);
                      }
                    }
              }
              className={`relative w-full h-full bg-slate-950 overflow-hidden ${
                readOnly ? "pointer-events-none select-none" : "cursor-pointer"
              } flex items-center justify-center`}
            >
              {item.imageUrl ? (
                <div className={`w-full h-full ${readOnly ? "" : "group-hover:scale-105 transition-transform duration-300"}`}>
                  <img
                    src={item.imageUrl}
                    alt={l === "ar" ? "صورة أشعة" : l === "en" ? "X-ray image" : "Cliché radio"}
                    style={
                      radioRot !== 0
                        ? {
                            transform: `rotate(${radioRot}deg)${
                              radioRot % 180 !== 0 ? " scale(1.35)" : ""
                            }`,
                          }
                        : undefined
                    }
                    className="w-full h-full object-cover filter contrast-125"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-indigo-300 p-2 text-center">
                  <Upload size={16} className="mb-1" />
                  <span className="text-[10px] font-bold leading-tight">
                    {l === "ar" ? "إرفاق صورة أشعة" : l === "en" ? "Attach X-ray" : "Attacher un cliché"}
                  </span>
                </div>
              )}
              {isLastWithMore && (
                <span className="pointer-events-none absolute bottom-1.5 left-1.5 z-10 px-2 py-0.5 rounded-lg bg-slate-950/80 text-white text-[11px] font-black shadow-md border border-white/25">
                  +{hiddenCount}
                </span>
              )}
            </div>

            {!readOnly && item.photoId && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmDeleteDialog({
                    id: item.photoId!,
                    type: "radiology",
                    label:
                      l === "ar"
                        ? `صورة الأشعة هذه (${item.type})`
                        : l === "en"
                        ? `this X-ray (${item.type})`
                        : `ce cliché radiologique (${item.type})`,
                  });
                }}
                className="absolute bottom-0 right-0 z-10 p-1 rounded-tl-md bg-slate-950/75 hover:bg-rose-600 text-rose-300 hover:text-white opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-150 cursor-pointer"
                title={l === "ar" ? "حذف الأشعة" : l === "en" ? "Delete X-ray" : "Supprimer la radio"}
              >
                <Trash2 size={10} />
              </button>
            )}
          </div>
          );
        })}

        {!readOnly && typeof addTargetTooth === "string" && addTargetTooth !== "__GENERAL__" && (() => {
          const isEmptyBase = visibleMediaCount % 2 === 0;
          const isEmptySm = visibleMediaCount % 3 === 0;
          const isEmptyMd = visibleMediaCount % 4 === 0;
          const isEmptyLg = visibleMediaCount % 5 === 0;
          const addTilesContainerClass = [
            "flex items-stretch self-start min-w-0 w-full",
            isEmptyBase
              ? "col-span-2 flex-row gap-3 aspect-auto"
              : "col-span-1 flex-col gap-1.5 aspect-[4/3]",
            isEmptySm
              ? "sm:col-span-2 sm:flex-row sm:gap-3 sm:aspect-auto"
              : "sm:col-span-1 sm:flex-col sm:gap-1.5 sm:aspect-[4/3]",
            isEmptyMd
              ? "md:col-span-2 md:flex-row md:gap-3 md:aspect-auto"
              : "md:col-span-1 md:flex-col md:gap-1.5 md:aspect-[4/3]",
            isEmptyLg
              ? "lg:col-span-2 lg:flex-row lg:gap-3 lg:aspect-auto"
              : "lg:col-span-1 lg:flex-col lg:gap-1.5 lg:aspect-[4/3]",
          ].join(" ");
          const addTileSizingClass = [
            "flex-1 min-w-0",
            isEmptyBase ? "h-[66px]" : "min-h-0 h-auto w-full",
            isEmptySm ? "sm:h-[70px] sm:min-h-0" : "sm:min-h-0 sm:h-auto sm:w-full",
            isEmptyMd ? "md:h-[70px] md:min-h-0" : "md:min-h-0 md:h-auto md:w-full",
            isEmptyLg ? "lg:h-[70px] lg:min-h-0" : "lg:min-h-0 lg:h-auto lg:w-full",
          ].join(" ");
          return (
          <div className={addTilesContainerClass}>
            {/* Demi-tuile d'ajout de photo clinique */}
            <button
              type="button"
              data-testid="add-photo-tile"
              disabled={isUploadingPhoto}
              onClick={async () => {
                setNewPhotoTooth(addTargetTooth);
                pendingPhotoToothRef.current = addTargetTooth;
                const urls = await pickImagesForChannel(
                  "photos",
                  "Importer des photos cliniques",
                  photoFileInputRef
                );
                if (urls && urls.length > 0) {
                  await savePhotoDataUrls(urls, addTargetTooth);
                }
              }}
              title={
                addTargetTooth
                  ? `Ajouter des photos cliniques pour la dent #${addTargetTooth}`
                  : "Ajouter des photos cliniques"
              }
              aria-label="Ajouter une photo clinique"
              className={`group relative ${addTileSizingClass} px-3 rounded-lg border-2 border-dashed border-emerald-400/80 hover:border-emerald-500 bg-gradient-to-r from-emerald-50 via-white to-teal-50/90 hover:from-emerald-100/70 hover:to-teal-50 shadow-2xs hover:shadow-md overflow-hidden flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 select-none`}
            >
              <div className="relative flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 64 48"
                  className="w-8 h-6 sm:w-9 sm:h-[27px] drop-shadow-xs transition-transform duration-200 group-hover:scale-105"
                  aria-hidden="true"
                >
                  <rect
                    x="2"
                    y="2"
                    width="60"
                    height="44"
                    rx="7"
                    fill="#ecfdf5"
                    stroke="#10b981"
                    strokeWidth="2.5"
                  />
                  <circle cx="20" cy="16" r="5" fill="#f59e0b" opacity="0.85" />
                  <path
                    d="M6 38 L22 22 L34 33 L44 24 L58 38 Z"
                    fill="#34d399"
                    opacity="0.8"
                  />
                  <path
                    d="M6 38 L22 22 L32 32 L18 38 Z"
                    fill="#10b981"
                    opacity="0.65"
                  />
                </svg>
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-sm ring-1 ring-white">
                  {isUploadingPhoto ? (
                    <Loader2 size={9} className="animate-spin" />
                  ) : (
                    <Plus size={10} strokeWidth={3} />
                  )}
                </span>
              </div>
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 leading-none truncate">
                Photo
              </span>
            </button>

            {/* Demi-tuile d'ajout de radiographie */}
            <button
              type="button"
              data-testid="add-radio-tile"
              disabled={isUploadingRadio}
              onClick={async () => {
                setNewRadioTooth(addTargetTooth);
                pendingRadioToothRef.current = addTargetTooth;
                const urls = await pickImagesForChannel(
                  "radios",
                  "Importer des clichés radiologiques",
                  radioFileInputRef
                );
                if (urls && urls.length > 0) {
                  await saveRadioDataUrls(urls, addTargetTooth);
                }
              }}
              title={
                addTargetTooth
                  ? `Ajouter des examens radiologiques pour la dent #${addTargetTooth}`
                  : "Ajouter des examens radiologiques"
              }
              aria-label="Ajouter une radiographie"
              className={`group relative ${addTileSizingClass} px-3 rounded-lg border-2 border-dashed border-slate-500/80 hover:border-cyan-400 bg-gradient-to-r from-slate-800 via-slate-900 to-slate-950 hover:from-slate-800 hover:to-slate-900 shadow-2xs hover:shadow-md overflow-hidden flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-[0.98] disabled:opacity-60 select-none`}
            >
              <div className="relative flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 64 48"
                  className="w-8 h-6 sm:w-9 sm:h-[27px] transition-transform duration-200 group-hover:scale-105"
                  aria-hidden="true"
                >
                  <rect
                    x="2"
                    y="2"
                    width="60"
                    height="44"
                    rx="7"
                    fill="#0b1220"
                    stroke="#64748b"
                    strokeWidth="2.5"
                  />
                  {/* Coins repères de film radio */}
                  <path
                    d="M10 12 V8 H14 M50 8 H54 V12 M10 36 V40 H14 M50 40 H54 V36"
                    stroke="#94a3b8"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.7"
                  />
                  {/* Silhouette dent radiographique */}
                  <path
                    d="M25 12 C21 12 19 16 20 21 C21 25 22 27 22 33 C22 37 25 38 26.5 34 L29 27 C30 25 34 25 35 27 L37.5 34 C39 38 42 37 42 33 C42 27 43 25 44 21 C45 16 43 12 39 12 C36 12 34 13.5 32 13.5 C30 13.5 28 12 25 12 Z"
                    fill="#e2e8f0"
                    opacity="0.82"
                  />
                  <path
                    d="M26 22 C26.5 25 26 29 25 33 M38 22 C37.5 25 38 29 39 33"
                    stroke="#0f172a"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.55"
                  />
                </svg>
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center shadow-sm ring-1 ring-slate-900">
                  {isUploadingRadio ? (
                    <Loader2 size={9} className="animate-spin" />
                  ) : (
                    <Plus size={10} strokeWidth={3} />
                  )}
                </span>
              </div>
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-200 leading-none truncate">
                Radio
              </span>
            </button>
          </div>
          );
        })()}
      </div>
    );
  };

  const teethArch = dentitionType === "adult" ? ADULT_TEETH : CHILD_TEETH;

  const odontogramCardBody = (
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

      <input
        ref={photoModalFileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handlePhotoFilesSelected(e.target.files);
          e.target.value = "";
        }}
      />

      <input
        ref={radioFileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleDirectRadioFilesSelected(e.target.files);
          e.target.value = "";
        }}
      />

      <input
        ref={radioModalFileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleRadioFilesSelected(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Top Banner & Controls */}
      <div dir="ltr" className={`flex items-center justify-between gap-2 sm:gap-3 pb-2.5 border-b ${genderPalette.odontogramFooterBorder} relative z-30 w-full min-w-0 md:shrink-0`}>
        {/* À gauche : Mode Adulte vs Lactéal */}
        <div className="flex items-center justify-start shrink-0">
          <div className="inline-flex items-center p-0.5 sm:p-1 bg-white/65 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold border border-white/75 shadow-2xs shrink-0">
            <button
              type="button"
              data-control-button="true"
              onClick={() => {
                if (dentitionType !== "adult") {
                  setDentitionType("adult");
                  setSelectedTooth(null);
                }
              }}
              className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer ${
                dentitionType === "adult"
                  ? "bg-white text-blue-700 shadow-xs font-black"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {l === "ar" ? "بالغين" : l === "en" ? "Adult" : "Adulte"}
            </button>
            <button
              type="button"
              data-control-button="true"
              onClick={() => {
                if (dentitionType !== "child") {
                  setDentitionType("child");
                  setSelectedTooth(null);
                }
              }}
              className={`px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-md sm:rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                dentitionType === "child"
                  ? "bg-white text-blue-700 shadow-xs font-black"
                  : treatedChildTeethCount > 0
                  ? "text-emerald-800 hover:text-emerald-950 bg-emerald-100/80 hover:bg-emerald-100 font-bold"
                  : "text-slate-600 hover:text-slate-900"
              }`}
              title={
                treatedChildTeethCount > 0
                  ? l === "ar"
                    ? `${treatedChildTeethCount} أسنان لبنية معالجة`
                    : l === "en"
                    ? `${treatedChildTeethCount} treated primary ${treatedChildTeethCount > 1 ? "teeth" : "tooth"}`
                    : `${treatedChildTeethCount} dent${treatedChildTeethCount > 1 ? "s" : ""} lactéale${treatedChildTeethCount > 1 ? "s" : ""} traitée${treatedChildTeethCount > 1 ? "s" : ""}`
                  : undefined
              }
            >
              <span>{l === "ar" ? "أسنان لبنية" : l === "en" ? "Primary" : "Lactéal"}</span>
              {treatedChildTeethCount > 0 && (
                <span
                  className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-black leading-none shadow-2xs ${
                    dentitionType === "child"
                      ? "bg-blue-600 text-white"
                      : "bg-emerald-600 text-white"
                  }`}
                >
                  {treatedChildTeethCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* À droite de l'odontogramme : Orienter vers la salle d'attente (Desktop) */}
        <div className="hidden md:flex items-center justify-end justify-self-end shrink-0">
          {headerCenterSlot || null}
        </div>
      </div>

      {/* Main Dental Arch - Separated Tables */}
      <div className="space-y-2.5 sm:space-y-3 md:space-y-0 md:flex-1 md:flex md:flex-col md:justify-center md:gap-2.5 w-full min-w-0">
        {/* 1. MÂCHOIRE SUPÉRIEURE */}
        <div
          onClick={
            isUpperTotalProthese && !isMultiSelectMode
              ? () => {
                  setSelectedTooth(null);
                  onSelectOtherSpecialty?.("Prothèse", "Prothèse totale");
                }
              : undefined
          }
          title={
            isUpperTotalProthese
              ? "Prothèse totale (Haut) — Cliquer pour ouvrir Prothèse et implant"
              : undefined
          }
          className={`${genderPalette.odontogramArchBgClass} rounded-xl sm:rounded-3xl ${
            dentitionType === "adult"
              ? "pt-2.5 pb-1 px-0.5 sm:py-2 sm:px-1.5"
              : "pt-3.5 pb-1.5 px-1.5 sm:p-4"
          } border ${
            isUpperTotalProthese
              ? "border-rose-300 ring-1 ring-rose-200/80 cursor-pointer hover:border-rose-400 hover:ring-2 hover:ring-rose-300/70 hover:bg-rose-50/25"
              : genderPalette.odontogramArchBorderClass
          } shadow-xs w-full max-w-full min-w-0 overflow-hidden transition-all`}
        >
          {/* Mobile Display: Row 1 (11..18) and Row 2 (21..28) */}
          <div className="md:hidden space-y-3 sm:space-y-3.5 w-full min-w-0">
            <div className={dentitionType === "adult" ? "flex items-stretch gap-0 w-full min-w-0" : "grid grid-cols-5 gap-0.5 sm:gap-1 w-full min-w-0"}>
              {(dentitionType === "adult" ? ADULT_MOBILE_ROWS[0] : CHILD_MOBILE_ROWS[0]).map(renderToothCell)}
            </div>
            <div className={dentitionType === "adult" ? "flex items-stretch gap-0 w-full min-w-0" : "grid grid-cols-5 gap-0.5 sm:gap-1 w-full min-w-0"}>
              {(dentitionType === "adult" ? ADULT_MOBILE_ROWS[1] : CHILD_MOBILE_ROWS[1]).map(renderToothCell)}
            </div>
          </div>

          {/* Desktop Display: Side-by-side with midline */}
          <div className="hidden md:block w-full">
            <div
              className={`flex items-center justify-between ${
                isUpperTotalProthese
                  ? "gap-0"
                  : dentitionType === "adult"
                  ? "gap-0.5"
                  : "gap-1 sm:gap-1.5"
              } w-full`}
            >
              {/* Upper Right Quadrant */}
              <div className={dentitionType === "adult" ? "flex items-stretch gap-0 flex-1 min-w-0" : "grid grid-cols-5 gap-1 sm:gap-1.5 flex-1 min-w-0"}>
                {teethArch.upper.right.map(renderToothCell)}
              </div>

              {/* Central Midline Divider */}
              {isUpperTotalProthese ? (
                <div className="h-[124px] sm:h-[144px] md:h-[152px] lg:h-[164px] xl:h-[170px] w-[2px] shrink-0 relative flex items-center justify-center">
                  <div className="absolute top-[20px] sm:top-[22px] left-0 right-0 h-[44%] bg-gradient-to-b from-[#d96585] via-[#ee87a3] to-[#f5a4ba] border-t border-[#c94e70]" />
                  <span className="relative z-10 w-[1px] h-24 bg-rose-400/50 rounded-full" />
                </div>
              ) : (
                <div
                  className={`${
                    dentitionType === "adult" ? "h-32 lg:h-36 mx-0.5" : "h-20 sm:h-24 mx-1 sm:mx-1.5"
                  } w-0.5 bg-slate-300 rounded-full shrink-0 flex items-center justify-center transition-all`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                </div>
              )}

              {/* Upper Left Quadrant */}
              <div className={dentitionType === "adult" ? "flex items-stretch gap-0 flex-1 min-w-0" : "grid grid-cols-5 gap-1 sm:gap-1.5 flex-1 min-w-0"}>
                {teethArch.upper.left.map(renderToothCell)}
              </div>
            </div>
          </div>
        </div>

        {/* 2. MÂCHOIRE INFÉRIEURE */}
        <div
          onClick={
            isLowerTotalProthese && !isMultiSelectMode
              ? () => {
                  setSelectedTooth(null);
                  onSelectOtherSpecialty?.("Prothèse", "Prothèse totale");
                }
              : undefined
          }
          title={
            isLowerTotalProthese
              ? "Prothèse totale (Bas) — Cliquer pour ouvrir Prothèse et implant"
              : undefined
          }
          className={`${genderPalette.odontogramArchBgClass} rounded-xl sm:rounded-3xl ${
            dentitionType === "adult"
              ? "pt-2.5 pb-1 px-0.5 sm:py-2 sm:px-1.5"
              : "pt-3.5 pb-1.5 px-1.5 sm:p-4"
          } border ${
            isLowerTotalProthese
              ? "border-rose-300 ring-1 ring-rose-200/80 cursor-pointer hover:border-rose-400 hover:ring-2 hover:ring-rose-300/70 hover:bg-rose-50/25"
              : genderPalette.odontogramArchBorderClass
          } shadow-xs w-full max-w-full min-w-0 overflow-hidden transition-all`}
        >
          {/* Mobile Display: Row 3 (31..38) and Row 4 (41..48) */}
          <div className="md:hidden space-y-3 sm:space-y-3.5 w-full min-w-0">
            <div className={dentitionType === "adult" ? "flex items-stretch gap-0 w-full min-w-0" : "grid grid-cols-5 gap-0.5 sm:gap-1 w-full min-w-0"}>
              {(dentitionType === "adult" ? ADULT_MOBILE_ROWS[2] : CHILD_MOBILE_ROWS[2]).map(renderToothCell)}
            </div>
            <div className={dentitionType === "adult" ? "flex items-stretch gap-0 w-full min-w-0" : "grid grid-cols-5 gap-0.5 sm:gap-1 w-full min-w-0"}>
              {(dentitionType === "adult" ? ADULT_MOBILE_ROWS[3] : CHILD_MOBILE_ROWS[3]).map(renderToothCell)}
            </div>
          </div>

          {/* Desktop Display: Side-by-side with midline */}
          <div className="hidden md:block w-full">
            <div
              className={`flex items-center justify-between ${
                isLowerTotalProthese
                  ? "gap-0"
                  : dentitionType === "adult"
                  ? "gap-0.5"
                  : "gap-1 sm:gap-1.5"
              } w-full`}
            >
              {/* Lower Right Quadrant */}
              <div className={dentitionType === "adult" ? "flex items-stretch gap-0 flex-1 min-w-0" : "grid grid-cols-5 gap-1 sm:gap-1.5 flex-1 min-w-0"}>
                {teethArch.lower.right.map(renderToothCell)}
              </div>

              {/* Central Midline Divider */}
              {isLowerTotalProthese ? (
                <div className="h-[124px] sm:h-[144px] md:h-[152px] lg:h-[164px] xl:h-[170px] w-[2px] shrink-0 relative flex items-center justify-center">
                  <div className="absolute bottom-[20px] sm:bottom-[22px] left-0 right-0 h-[44%] bg-gradient-to-t from-[#d96585] via-[#ee87a3] to-[#f5a4ba] border-b border-[#c94e70]" />
                  <span className="relative z-10 w-[1px] h-24 bg-rose-400/50 rounded-full" />
                </div>
              ) : (
                <div
                  className={`${
                    dentitionType === "adult" ? "h-32 lg:h-36 mx-0.5" : "h-20 sm:h-24 mx-1 sm:mx-1.5"
                  } w-0.5 bg-slate-300 rounded-full shrink-0 flex items-center justify-center transition-all`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                </div>
              )}

              {/* Lower Left Quadrant */}
              <div className={dentitionType === "adult" ? "flex items-stretch gap-0 flex-1 min-w-0" : "grid grid-cols-5 gap-1 sm:gap-1.5 flex-1 min-w-0"}>
                {teethArch.lower.left.map(renderToothCell)}
              </div>
            </div>
          </div>
        </div>
      </div>


      </>
  );

  const isSingleToothDetailsOpen = Boolean(selectedTooth);
  const isFullScreenDetailsOpen = isSingleToothDetailsOpen || showAllDetails;

  const displayedDetailEntries = useMemo(() => {
    if (selectedTooth) {
      const toothTxList = getTreatmentsForTooth(selectedTooth);
      if (toothTxList.length === 0) return [];
      const existing = detailEntries.find((entry) => entry.key === selectedTooth);
      if (existing) return [existing];
      return [
        {
          kind: "tooth" as const,
          key: selectedTooth,
          dayMs: 0,
          tieMs: 0,
          fallbackMs: 0,
        },
      ];
    }
    return detailEntries;
  }, [selectedTooth, detailEntries, getTreatmentsForTooth]);

  const hasBlockingOverlayModal =
    isExternalModalOpen ||
    isAddPhotoModalOpen ||
    isAddRadioModalOpen ||
    isHeaderMotifModalOpen ||
    selectedTreatmentForEdit ||
    lightboxItem ||
    confirmDeleteDialog;

  const getToothDisplayMotif = useCallback(
    (toothTxList: Treatment[]): string => {
      const clinical = toothTxList
        .filter((t) => !isVersementTreatment(t))
        .sort(compareTreatmentsChronologicalDesc);
      for (const t of clinical) {
        const m = (t.motifConsultation || t.motif || "").trim();
        if (m) return m;
      }
      for (const t of toothTxList) {
        const m = (t.motifConsultation || t.motif || "").trim();
        if (m) return m;
      }
      return "";
    },
    [isVersementTreatment]
  );

  const handleOpenHeaderMotifModal = useCallback(
    (toothNum: string, toothTxList: Treatment[]) => {
      if (toothTxList.length === 0) {
        if (onAddActForTooth) {
          if (toothNum === "__GENERAL__") {
            onAddActForTooth("", "Autre acte général", "", { forceNewGroup: true });
          } else {
            onAddActForTooth(toothNum, "Soin dentaire", "", { forceNewGroup: true });
          }
        }
        return;
      }
      setHeaderMotifToothNum(toothNum);
      setHeaderMotifDraft(getToothDisplayMotif(toothTxList));
      setIsHeaderMotifModalOpen(true);
    },
    [getToothDisplayMotif, onAddActForTooth]
  );

  const handleCancelInlineObsEdit = useCallback(() => {
    setEditingObsTxId(null);
    setEditingObsDraft("");
  }, []);

  const handleCommitInlineObsEdit = useCallback(
    async (targetTx: Treatment, previousObs: string) => {
      if (!onUpdateTreatment || isSavingInlineObs) {
        setEditingObsTxId(null);
        return;
      }
      const trimmed = editingObsDraft.trim();
      setEditingObsTxId(null);
      setEditingObsDraft("");
      if (trimmed === previousObs.trim()) return;

      setIsSavingInlineObs(true);
      try {
        await onUpdateTreatment({
          ...targetTx,
          observation: trimmed,
          observations: trimmed,
          note: trimmed,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Failed to update observation inline:", err);
      } finally {
        setIsSavingInlineObs(false);
      }
    },
    [onUpdateTreatment, isSavingInlineObs, editingObsDraft]
  );

  const handleCancelInlineDateEdit = useCallback(() => {
    setEditingDateTxId(null);
    setEditingDateDraft("");
  }, []);

  const handleCommitInlineDateEdit = useCallback(
    async (targetTx: Treatment) => {
      if (!onUpdateTreatment || isSavingInlineDate) {
        setEditingDateTxId(null);
        return;
      }
      const isoDate = parseMaskedDateToIso(editingDateDraft);
      setEditingDateTxId(null);
      setEditingDateDraft("");
      if (!isoDate) return;

      const existingIso = /^(\d{4}-\d{2}-\d{2})/.exec((targetTx.date || "").trim())?.[1] || "";
      if (isoDate === existingIso) return;

      setIsSavingInlineDate(true);
      try {
        await onUpdateTreatment({
          ...targetTx,
          date: isoDate,
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Failed to update date inline:", err);
      } finally {
        setIsSavingInlineDate(false);
      }
    },
    [onUpdateTreatment, isSavingInlineDate, editingDateDraft]
  );

  const handleCancelInlinePaidEdit = useCallback(() => {
    setEditingPaidTxId(null);
    setEditingPaidDraft("");
  }, []);

  const handleCommitInlinePaidEdit = useCallback(
    async (targetTx: Treatment, previousPaid: number, isVers: boolean) => {
      if (!onUpdateTreatment || isSavingInlinePaid) {
        setEditingPaidTxId(null);
        return;
      }
      const cleanDigits = editingPaidDraft.replace(/[^\d]/g, "");
      setEditingPaidTxId(null);
      setEditingPaidDraft("");
      if (cleanDigits === "") return;

      const newPaid = Math.max(0, parseInt(cleanDigits, 10) || 0);
      if (newPaid === Math.round(previousPaid)) return;

      setIsSavingInlinePaid(true);
      try {
        await onUpdateTreatment({
          ...targetTx,
          paid: newPaid,
          ...(isVers ? { price: newPaid } : {}),
          updatedAt: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Failed to update paid amount inline:", err);
      } finally {
        setIsSavingInlinePaid(false);
      }
    },
    [onUpdateTreatment, isSavingInlinePaid, editingPaidDraft]
  );

  const handleCancelInlineTotalPriceEdit = useCallback(() => {
    setEditingTotalPriceKey(null);
    setEditingTotalPriceDraft("");
  }, []);

  const handleCommitInlineTotalPriceEdit = useCallback(
    async (
      toothTreatmentsList: Treatment[],
      currentTotalPrice: number,
      groups: Array<{ items: Treatment[]; effectivePrice: number }>
    ) => {
      if (!onUpdateTreatment || isSavingInlinePrice) {
        setEditingTotalPriceKey(null);
        return;
      }
      const cleanDigits = editingTotalPriceDraft.replace(/[^\d]/g, "");
      setEditingTotalPriceKey(null);
      setEditingTotalPriceDraft("");
      if (cleanDigits === "") return;

      const newPrice = Math.max(0, parseInt(cleanDigits, 10) || 0);
      if (newPrice === Math.round(currentTotalPrice)) return;

      const clinicalTargets = toothTreatmentsList.filter(
        (item) => !isVersementTreatment(item)
      );
      if (clinicalTargets.length === 0) return;

      const nowIso = new Date().toISOString();
      setIsSavingInlinePrice(true);
      try {
        const clinicalGroups = groups.filter((g) =>
          g.items.some((it) => !isVersementTreatment(it))
        );

        if (newPrice === 0) {
          for (const targetTx of clinicalTargets) {
            await onUpdateTreatment({
              ...targetTx,
              price: 0,
              globalEstimatedPrice: 0,
              isFree: true,
              updatedAt: nowIso,
            });
          }
        } else if (clinicalGroups.length <= 1) {
          if (clinicalTargets.length === 1) {
            await onUpdateTreatment({
              ...clinicalTargets[0],
              price: newPrice,
              globalEstimatedPrice: newPrice,
              isFree: false,
              updatedAt: nowIso,
            });
          } else {
            for (const targetTx of clinicalTargets) {
              await onUpdateTreatment({
                ...targetTx,
                globalEstimatedPrice: newPrice,
                isFree: false,
                updatedAt: nowIso,
              });
            }
          }
        } else {
          const primaryGroup = clinicalGroups[0];
          const otherGroupsTotal = clinicalGroups
            .slice(1)
            .reduce((sum, g) => sum + (Number(g.effectivePrice) || 0), 0);
          const primaryBudget = Math.max(0, newPrice - otherGroupsTotal);
          const primaryClinical = primaryGroup.items.filter(
            (it) => !isVersementTreatment(it)
          );

          if (primaryClinical.length === 1) {
            await onUpdateTreatment({
              ...primaryClinical[0],
              price: primaryBudget,
              globalEstimatedPrice: primaryBudget,
              isFree: primaryBudget === 0,
              updatedAt: nowIso,
            });
          } else {
            for (const targetTx of primaryClinical) {
              await onUpdateTreatment({
                ...targetTx,
                globalEstimatedPrice: primaryBudget,
                ...(primaryBudget === 0 ? { price: 0, isFree: true } : { isFree: false }),
                updatedAt: nowIso,
              });
            }
          }
        }
      } catch (err) {
        console.error("Failed to update total price inline:", err);
      } finally {
        setIsSavingInlinePrice(false);
      }
    },
    [onUpdateTreatment, isSavingInlinePrice, editingTotalPriceDraft, isVersementTreatment]
  );

  const handleCancelInlineToothEdit = useCallback(() => {
    setEditingToothKey(null);
    setEditingToothDraft("");
  }, []);

  const handleCommitInlineToothEdit = useCallback(
    async (oldToothNum: string, toothTreatmentsList: Treatment[]) => {
      if (!onUpdateTreatment || isSavingInlineTooth) {
        setEditingToothKey(null);
        setEditingToothDraft("");
        return;
      }
      const nextTooth = editingToothDraft.trim();
      setEditingToothKey(null);
      setEditingToothDraft("");

      if (!nextTooth || nextTooth === oldToothNum || !isValidFdiToothNumber(nextTooth)) {
        return;
      }
      if (toothTreatmentsList.length === 0) return;

      const byId = new Map<string, Treatment>();
      for (const tx of toothTreatmentsList) {
        if (!tx?.id) continue;
        byId.set(String(tx.id), tx);
        const siblings = findActSiblingTreatments({
          sourceTreatment: tx,
          allTreatments: treatments || [],
          patientId: patient?.id,
        });
        for (const sib of siblings) {
          if (sib?.id && !byId.has(String(sib.id))) {
            byId.set(String(sib.id), sib);
          }
        }
      }

      const targets = Array.from(byId.values());
      if (targets.length === 0) return;

      const fallbackGroupId =
        Date.now().toString(36) + Math.random().toString(36).substring(2);
      const sharedGroupId = resolveActSharedGroupId(
        targets[0],
        targets.slice(1),
        fallbackGroupId
      );
      const nowIso = new Date().toISOString();

      setIsSavingInlineTooth(true);
      try {
        for (const targetTx of targets) {
          await onUpdateTreatment({
            ...targetTx,
            toothNumber: [nextTooth],
            ...((targetTx as any).tooth_number !== undefined
              ? { tooth_number: [nextTooth] }
              : {}),
            groupId: sharedGroupId,
            updatedAt: nowIso,
          });
        }

        const movedIds = new Set(targets.map((tx) => String(tx.id)));
        const oldToothStillHasTx = (treatments || []).some((cand) => {
          if (!cand || movedIds.has(String(cand.id))) return false;
          const pid = String(cand.patientId || (cand as any).patient_id || "");
          if (pid && patient?.id && pid !== String(patient.id)) return false;
          return extractToothKeys(cand).includes(oldToothNum);
        });
        const { nextStates, changed } = computeToothStatesAfterMove(
          toothStates,
          oldToothNum,
          nextTooth,
          oldToothStillHasTx
        );
        if (changed) {
          setToothStates(nextStates);
          onUpdatePatient?.({ ...patient, toothStates: nextStates });
          if (patient?.id) {
            try {
              await fetch(`/api/patients/${patient.id}/tooth-states`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ toothStates: nextStates }),
              });
            } catch (err) {
              console.error("Failed to save tooth states after tooth change:", err);
            }
          }
        }

        if (selectedTooth === oldToothNum) {
          setSelectedTooth(nextTooth);
        }
      } catch (err) {
        console.error("Failed to update tooth number inline:", err);
      } finally {
        setIsSavingInlineTooth(false);
      }
    },
    [
      onUpdateTreatment,
      isSavingInlineTooth,
      editingToothDraft,
      treatments,
      patient,
      toothStates,
      onUpdatePatient,
      selectedTooth,
      extractToothKeys,
    ]
  );

  const handleSaveHeaderMotif = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!headerMotifToothNum || !onUpdateTreatment || isSavingHeaderMotif) return;
      const trimmed = headerMotifDraft.trim();
      setIsSavingHeaderMotif(true);
      try {
        const targetList = getTreatmentsForTooth(headerMotifToothNum);
        const clinicalTargets = targetList.filter((t) => !isVersementTreatment(t));
        const targetsToUpdate =
          clinicalTargets.length > 0 ? clinicalTargets : targetList;
        const nowIso = new Date().toISOString();
        for (const targetTx of targetsToUpdate) {
          await onUpdateTreatment({
            ...targetTx,
            motifConsultation: trimmed,
            motif: trimmed,
            updatedAt: nowIso,
          });
        }
        setIsHeaderMotifModalOpen(false);
        setHeaderMotifToothNum(null);
      } catch (err) {
        console.error("Failed to update tooth motif:", err);
      } finally {
        setIsSavingHeaderMotif(false);
      }
    },
    [
      headerMotifToothNum,
      headerMotifDraft,
      isSavingHeaderMotif,
      getTreatmentsForTooth,
      isVersementTreatment,
      onUpdateTreatment,
    ]
  );

  useEffect(() => {
    if (!isHeaderMotifModalOpen) return;
    const handleMotifEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (!isSavingHeaderMotif) {
          setIsHeaderMotifModalOpen(false);
          setHeaderMotifToothNum(null);
        }
      }
    };
    window.addEventListener("keydown", handleMotifEscape, true);
    return () => window.removeEventListener("keydown", handleMotifEscape, true);
  }, [isHeaderMotifModalOpen, isSavingHeaderMotif]);

  const headerMotifOptions = useMemo(() => {
    if (!isHeaderMotifModalOpen) {
      return {
        leftTitle: "Symptômes",
        rightTitle: "Demandes & Suivi",
        leftMotifs: [] as string[],
        rightMotifs: [] as string[],
      };
    }
    const config = loadCustomQuickMotifs(
      receptionSettings?.interfaceConfig?.waitingRoom?.quickMotifs
    );
    const isGeneral = headerMotifToothNum === "__GENERAL__";
    const leftList = isGeneral ? config.generalSymptomes : config.symptomes;
    const rightList = isGeneral ? config.generalDemandes : config.demandes;
    return {
      leftTitle: isGeneral ? "Symptômes & Soins" : "Symptômes",
      rightTitle:
        leftList.length > 0 && rightList.length > 0
          ? "Demandes & Suivi"
          : "Motif de consultation",
      leftMotifs: leftList,
      rightMotifs: rightList,
    };
  }, [
    isHeaderMotifModalOpen,
    headerMotifToothNum,
    receptionSettings?.interfaceConfig?.waitingRoom?.quickMotifs,
  ]);

  const renderToolbarMotifButton = (
    toothNum: string,
    toothTxList: Treatment[],
    customBtnClass?: string,
    readOnly = false
  ) => {
    const motifValue = getToothDisplayMotif(toothTxList);
    if (readOnly) {
      return (
        <div className="order-last md:order-none w-full md:flex-1 md:min-w-0 flex justify-start">
          <div
            className={`h-9 md:h-10 w-full md:w-auto md:min-w-[320px] max-w-full px-3 sm:px-3.5 rounded-xl ${customBtnClass || "bg-white border border-slate-300/80"} text-[#0e4f63] shadow-sm flex items-center gap-2 min-w-0 select-none pointer-events-none`}
          >
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-black uppercase leading-[1.15] tracking-wide text-[#0e7490] whitespace-nowrap shrink-0">
              <span className="sr-only">Motif de consultation :</span>
              <span aria-hidden="true" className="inline-flex flex-col items-stretch text-left">
                <span className="flex w-full justify-between tracking-normal">
                  {"Motif de".split("").map((char, idx) => (
                    <span key={idx}>{char === " " ? "\u00A0" : char}</span>
                  ))}
                </span>
                <span>consultation</span>
              </span>
              <span aria-hidden="true" className="text-xs leading-none">:</span>
            </span>
            <span
              className={`text-xs sm:text-[13px] truncate ${
                motifValue
                  ? "font-bold text-slate-900"
                  : "font-medium text-slate-400 italic"
              }`}
            >
              {motifValue || "—"}
            </span>
          </div>
        </div>
      );
    }
    const isEmpty = !motifValue;
    return (
      <div className="flex-1 min-w-0 flex justify-start">
        <button
          type="button"
          onClick={() => handleOpenHeaderMotifModal(toothNum, toothTxList)}
          title={
            motifValue
              ? `${motifValue} — Cliquer pour modifier`
              : "Cliquer pour ajouter un motif de consultation"
          }
          className={`h-9 md:h-10 w-auto max-w-full opacity-100 ${customBtnClass || "bg-transparent border-0 shadow-none px-1"} text-[#0e4f63] flex items-center gap-2 min-w-0 transition-opacity duration-200 cursor-pointer group`}
        >
          <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[10.5px] font-black uppercase leading-[1.15] tracking-wide text-[#0e7490] whitespace-nowrap shrink-0">
            <span className="sr-only">Motif de consultation :</span>
            <span aria-hidden="true" className="inline-flex flex-col items-stretch text-left">
              <span className="flex w-full justify-between tracking-normal">
                {"Motif de".split("").map((char, idx) => (
                  <span key={idx}>{char === " " ? "\u00A0" : char}</span>
                ))}
              </span>
              <span>consultation</span>
            </span>
            <span aria-hidden="true" className="text-xs leading-none">:</span>
          </span>
          <span
            className={`text-xs sm:text-[13px] truncate ${
              motifValue
                ? "font-bold text-slate-900"
                : "font-medium text-slate-400 italic"
            }`}
          >
            {motifValue || "Ajouter un motif..."}
          </span>
        </button>
      </div>
    );
  };

  const navigateDetailTooth = useCallback(
    (direction: "next" | "prev") => {
      if (detailOrderedTreatedTeeth.length === 0) return;
      const currentIndex = selectedTooth
        ? detailOrderedTreatedTeeth.indexOf(selectedTooth)
        : -1;

      let nextIndex: number;
      if (currentIndex === -1) {
        nextIndex =
          direction === "next" ? 0 : detailOrderedTreatedTeeth.length - 1;
      } else if (direction === "next") {
        if (currentIndex >= detailOrderedTreatedTeeth.length - 1) return;
        nextIndex = currentIndex + 1;
      } else {
        if (currentIndex <= 0) return;
        nextIndex = currentIndex - 1;
      }

      const nextTooth = detailOrderedTreatedTeeth[nextIndex];
      if (!nextTooth || nextTooth === selectedTooth) return;
      setSelectedTooth(nextTooth);
      setShowAllDetails(false);
      detailMainRef.current?.scrollTo({ top: 0 });

      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && footerNavRef.current?.contains(activeEl)) {
        requestAnimationFrame(() => {
          const nextBtn = footerNavRef.current?.querySelector<HTMLButtonElement>(
            `[data-footer-tooth="${nextTooth}"]`
          );
          nextBtn?.focus({ preventScroll: true });
        });
      }
    },
    [detailOrderedTreatedTeeth, selectedTooth, setShowAllDetails]
  );

  useEffect(() => {
    if (!isFullScreenDetailsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (hasBlockingOverlayModal) return;

      if (e.key === "Escape") {
        setSelectedTooth(null);
        setShowAllDetails(false);
        return;
      }

      const isLeftKey = e.key === "ArrowLeft" || e.key === "Left";
      const isRightKey = e.key === "ArrowRight" || e.key === "Right";
      if (
        (isLeftKey || isRightKey) &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        detailOrderedTreatedTeeth.length > 0
      ) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable)
        ) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();
        navigateDetailTooth(isRightKey ? "next" : "prev");
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [
    isFullScreenDetailsOpen,
    hasBlockingOverlayModal,
    detailOrderedTreatedTeeth.length,
    navigateDetailTooth,
    setShowAllDetails,
  ]);

  useEffect(() => {
    if (!isMobileOpen || isFullScreenDetailsOpen) return;
    const handleMobileKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !hasBlockingOverlayModal) {
        onCloseMobile?.();
      }
    };
    window.addEventListener("keydown", handleMobileKeyDown);
    return () => window.removeEventListener("keydown", handleMobileKeyDown);
  }, [
    isMobileOpen,
    isFullScreenDetailsOpen,
    hasBlockingOverlayModal,
    onCloseMobile,
  ]);

  useEffect(() => {
    if (!isFullScreenDetailsOpen) return;
    if (!selectedTooth || !footerNavRef.current) return;
    const nav = footerNavRef.current;
    const activeButton = nav.querySelector<HTMLElement>(
      `[data-footer-tooth="${selectedTooth}"]`
    );
    if (activeButton) {
      const targetLeft =
        activeButton.offsetLeft - nav.clientWidth / 2 + activeButton.clientWidth / 2;
      nav.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth",
      });
    }
  }, [isFullScreenDetailsOpen, selectedTooth]);

  const fullScreenDetailsOverlay = isFullScreenDetailsOpen ? (
    <div
      dir="ltr"
      style={{ top: "var(--app-header-height, 74px)" }}
      className="fixed inset-x-0 bottom-0 z-[90] flex flex-col overflow-hidden select-auto bg-gradient-to-br from-[#d3dfe9] via-[#e2eaf2] to-[#ccd9e6] animate-in fade-in duration-150"
    >
      {/* Barre supérieure fixe (vue d'ensemble uniquement) */}
      {!isSingleToothDetailsOpen && (
        <header className={`sticky top-0 z-30 w-full ${appTheme.odontogramDetailHeaderBg} border-b shadow-md px-3 sm:px-4 md:px-4 py-2 md:py-2.5 shrink-0 flex items-center justify-start gap-2 sm:gap-3 md:gap-3 flex-wrap md:flex-nowrap`}>
          <div className="flex items-center gap-1.5 min-[375px]:gap-2 sm:gap-3 flex-wrap">
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setSelectedTooth(null);
                  setShowAllDetails(false);
                }}
                className={`w-9 h-9 md:w-10 md:h-10 rounded-xl ${appTheme.odontogramDetailBackBtn} text-white border flex items-center justify-center shadow-md transition-all cursor-pointer active:scale-95 shrink-0 group`}
                title={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
                aria-label={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
              >
                <ArrowLeft
                  size={18}
                  strokeWidth={2.5}
                  className="shrink-0 transition-transform group-hover:-translate-x-0.5"
                />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Contenu principal plein écran */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        <main
          ref={detailMainRef}
          className={`flex-1 overflow-y-auto overflow-x-hidden touch-pan-y p-3 sm:p-4 md:px-4 md:py-5 ${appTheme.pageBgClass}`}
          onTouchStart={(e) => {
            if (
              e.touches.length !== 1 ||
              hasBlockingOverlayModal ||
              detailOrderedTreatedTeeth.length <= 1
            ) {
              toothSwipeStartRef.current = null;
              return;
            }
            const target = e.target as HTMLElement | null;
            if (
              target &&
              (target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.tagName === "SELECT" ||
                target.isContentEditable)
            ) {
              toothSwipeStartRef.current = null;
              return;
            }
            toothSwipeStartRef.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          }}
          onTouchCancel={() => {
            toothSwipeStartRef.current = null;
          }}
          onTouchEnd={(e) => {
            const start = toothSwipeStartRef.current;
            toothSwipeStartRef.current = null;
            if (!start || e.changedTouches.length === 0 || hasBlockingOverlayModal) {
              return;
            }
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            const diffX = start.x - endX;
            const diffY = start.y - endY;
            if (Math.abs(diffX) > 48 && Math.abs(diffX) > Math.abs(diffY) * 1.35) {
              navigateDetailTooth(diffX > 0 ? "next" : "prev");
            }
          }}
        >
          <div
            data-tooth-details="true"
            className="w-full max-w-full space-y-5 pb-6"
          >
            {displayedDetailEntries.length > 0 ? (
              displayedDetailEntries.map((entry, index) => {
                const toothNum = entry.key;
                const toothTxList = getTreatmentsForTooth(toothNum);
                const toothTables = splitToothTreatmentsIntoTables(toothTxList);
                const toothPhotos = clinicalPhotos.filter((p) =>
                  (p.tooth || "").includes(toothNum)
                );
                const toothRadios = radiologyList.filter((r) =>
                  r.teeth.includes(toothNum)
                );
                const hasToothMedia = toothPhotos.length > 0 || toothRadios.length > 0;
                return isSingleToothDetailsOpen ? (
                  <div
                    key={`detail-tooth-${toothNum}`}
                    className="flex flex-col md:flex-row items-stretch md:items-start gap-3 sm:gap-3 md:gap-3 w-full animate-in fade-in duration-150"
                  >
                    <div className="w-full flex-1 min-w-0 flex flex-col gap-3 sm:gap-4">
                      <div className="w-full flex items-center justify-between gap-2 sm:gap-3 flex-wrap">
                        <div className="w-full sm:w-auto sm:flex-1 sm:min-w-0 flex items-center gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTooth(null);
                              setShowAllDetails(false);
                            }}
                            className={`w-9 h-9 md:w-10 md:h-10 rounded-xl ${appTheme.odontogramDetailBackBtn} !bg-[#308bbe] hover:!bg-[#2675a2] text-white border border-[#2675a2] flex items-center justify-center shadow-md transition-all cursor-pointer active:scale-95 shrink-0 group`}
                            title={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
                            aria-label={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
                          >
                            <ArrowLeft
                              size={18}
                              strokeWidth={2.5}
                              className="shrink-0 transition-transform group-hover:-translate-x-0.5"
                            />
                          </button>
                          {toothNum !== "__GENERAL__" &&
                            renderMobileTopToothBadge(
                              toothNum,
                              toothTxList.some(
                                (t) => getTreatmentCategory(t).key === "soin"
                              ) && toothStates[toothNum] !== "termine"
                            )}
                          {renderToolbarMotifButton(
                            toothNum,
                            toothTxList,
                            "bg-transparent border-0 shadow-none px-1"
                          )}
                        </div>
                        {(onAddActForTooth || toothNum !== "__GENERAL__") && (
                          <div className="ml-auto flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
                            {toothNum !== "__GENERAL__" && renderToothMediaActionButtons(toothNum, "rounded-[8px]")}
                            {onAddActForTooth && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (toothNum === "__GENERAL__") {
                                    onAddActForTooth("", "Autre acte général", "", { forceNewGroup: true });
                                  } else {
                                    onAddActForTooth(toothNum, "Soin dentaire", "", { forceNewGroup: true });
                                  }
                                }}
                                className="h-9 md:h-10 px-2.5 sm:px-3 lg:px-4 rounded-[8px] border border-[#9bbcd0] hover:border-[#308bbe] bg-[#f4f9fc] hover:bg-[#e4f0f6] text-[#0e4a5f] text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                              >
                                <Plus size={15} strokeWidth={2.75} className="shrink-0 text-[#308bbe] sm:w-4 sm:h-4" />
                                <span>Ajouter un nouveau acte</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Tableaux séparés des actes de la dent */}
                      {toothTables.length > 0 && (
                        <div className="w-full flex flex-col gap-3">
                          {toothTables.map((table) => {
                            const isTableUnfinishedSoin =
                              table.treatments.some(
                                (t) => getTreatmentCategory(t).key === "soin"
                              ) && toothStates[toothNum] !== "termine";
                            return (
                              <div
                                key={`detail-tooth-${toothNum}-${table.groupId}`}
                                className={`w-full min-w-0 rounded-2xl border-2 ${
                                  isTableUnfinishedSoin ? "border-[#eab308]" : "border-[#9bbcd0]"
                                } bg-white shadow-md overflow-hidden transition-colors`}
                              >
                                {renderToothTreatmentsTable(toothNum, table.treatments, true, false, table.groupId)}
                                {renderToothActionBar(toothNum, table.treatments, true, table.groupId)}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Photos cliniques et radiographies sous le cadre */}
                      {hasToothMedia && (
                        <div data-section="tooth-media-card" className="w-full">
                          {renderToothMediaGrid(
                            toothPhotos,
                            toothRadios,
                            "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                          )}
                        </div>
                      )}
                    </div>

                    {/* Grand numéro et grand dessin de la dent à droite du tableau (masqués sur mobile) */}
                    <div
                      className="hidden md:flex md:w-[196px] lg:w-[228px] shrink-0 flex-col items-center justify-start gap-3 pt-1"
                    >
                      {toothNum !== "__GENERAL__" && (() => {
                        const isToothImplant = hasImplantTreatment(toothTxList);
                        const isToothCrownOnImplant =
                          isToothImplant &&
                          (hasCrownOnImplantTreatment(toothTxList) ||
                            crownOnImplantTeethSet.has(toothNum));
                        const surgeryTx = toothTxList.find(
                          (t) => getTreatmentCategory(t).key === "chirurgie"
                        );
                        const protheseTx = toothTxList.find(
                          (t) => getTreatmentCategory(t).key === "prothese"
                        );
                        const isToothExtracted = Boolean(surgeryTx) && !isToothImplant;
                        const dominantCat =
                          toothTxList.length > 0
                            ? getTreatmentCategory(
                                isToothImplant
                                  ? protheseTx ||
                                      toothTxList.find((t) => hasImplantTreatment([t])) ||
                                      toothTxList[0]
                                  : surgeryTx || protheseTx || toothTxList[0]
                              )
                            : null;
                        const showDetailProtheseCrown =
                          shouldShowProtheseCrownVisual(toothTxList);
                        const isDetailPreparedCrown =
                          !isToothImplant &&
                          !isToothExtracted &&
                          hasCrownPreparationTreatment(toothTxList);
                        const detailCrownCategoryKey: ToothClinicalCategoryKey | null =
                          toothTxList.length === 0
                            ? null
                            : isToothImplant
                            ? "prothese"
                            : surgeryTx
                            ? "chirurgie"
                            : showDetailProtheseCrown
                            ? "prothese"
                            : isDetailPreparedCrown
                            ? null
                            : dominantCat?.key === "soin"
                            ? hasDefinitiveSoinTreatment(
                                toothTxList,
                                (t) => getTreatmentCategory(t).key === "soin"
                              )
                              ? "soin"
                              : null
                            : dominantCat?.key === "prothese"
                            ? null
                            : ((dominantCat?.key as ToothClinicalCategoryKey) || null);
                        const toothState = toothStates[toothNum];
                        const isToothCarie =
                          toothTxList.length === 0 && toothState === "carie";
                        const isToothDelabre =
                          toothTxList.length === 0 && toothState === "delabre";

                        const hasSoin = toothTxList.some(
                          (t) => getTreatmentCategory(t).key === "soin"
                        );
                        const isUnfinishedSoin = hasSoin && toothState !== "termine";
                        const toothNumberColorClass = isToothImplant
                          ? "text-teal-600"
                          : isToothExtracted || (toothTxList.length === 0 && toothState === "absent")
                          ? "text-red-500"
                          : isUnfinishedSoin
                          ? "text-[#eab308]"
                          : dominantCat?.key === "prothese"
                          ? "text-emerald-600"
                          : dominantCat?.key === "parodontologie"
                          ? "text-cyan-700"
                          : dominantCat?.key === "odf"
                          ? "text-purple-600"
                          : "text-[#0e7490]";

                        return (
                          <>
                            <AnatomicalToothSvg
                              toothNum={toothNum}
                              isSelected={false}
                              isCarie={isToothCarie}
                              isAbsent={false}
                              isDelabre={isToothDelabre}
                              hasTreatments={toothTxList.length > 0}
                              isImplant={isToothImplant}
                              isCrownOnImplant={isToothCrownOnImplant}
                              isPreparedCrown={isDetailPreparedCrown}
                              isExtracted={isToothExtracted}
                              extractionType={
                                isToothExtracted
                                  ? getExtractionTypeFromTreatments(toothTxList)
                                  : null
                              }
                              isRootTreated={hasEndoRootTreatment(toothTxList)}
                              isCanalsMedicated={hasMedicatedCanalsTreatment(toothTxList)}
                              isCanalsPrepared={hasPreparedCanalsTreatment(toothTxList)}
                              isPulpotec={hasPulpotecTreatment(toothTxList)}
                              isTemporaryDressing={hasTemporaryDressingTreatment(toothTxList)}
                              isOpenTooth={hasOpenToothTreatment(toothTxList)}
                              isAccessCavity={hasAccessCavityTreatment(toothTxList)}
                              isDefinitiveFilled={hasDefinitiveSoinTreatment(
                                toothTxList,
                                (t) => getTreatmentCategory(t).key === "soin"
                              )}
                              isAmalgamFilled={hasAmalgamFillingTreatment(toothTxList)}
                              isCustomMaterialFilled={hasCustomMaterialFillingTreatment(toothTxList)}
                              isComplexComposite={hasComplexCompositeTreatment(toothTxList)}
                              isOnlay={hasOnlayTreatment(toothTxList)}
                              isOverlay={hasOverlayTreatment(toothTxList)}
                              isTenonPost={hasTenonPostTreatment(toothTxList)}
                              coiffageKind={getCoiffagePulpaireKind(toothTxList)}
                              hasCoiffagePulpaire={getCoiffagePulpaireKind(toothTxList) !== null}
                              isInlayCore={hasInlayCoreTreatment(toothTxList)}
                              isProvisionalCrown={hasProvisionalCrownTreatment(toothTxList)}
                              categoryKey={detailCrownCategoryKey}
                              className="w-36 lg:w-44 h-auto drop-shadow-[0_8px_22px_rgba(0,0,0,0.32)] pointer-events-none select-none"
                            />
                            <span
                              aria-label={`Dent ${toothNum}`}
                              data-testid="header-tooth-number"
                              className={`text-[44px] lg:text-[52px] font-black font-stylish-numbers leading-[0.8] tracking-tight ${toothNumberColorClass} drop-shadow-[0_2px_6px_rgba(15,23,42,0.22)] select-none tabular-nums mt-1`}
                            >
                              {toothNum}
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <React.Fragment key={`detail-tooth-${toothNum}`}>
                    {index > 0 && (
                      <div
                        aria-hidden="true"
                        className="-mx-3 sm:-mx-4 md:-mx-4 border border-[#759bd6]"
                      />
                    )}
                    <div className="flex flex-col md:flex-row items-stretch md:items-start gap-3 sm:gap-3 md:gap-3 w-full">
                      {/* Tableaux de soins et médias de la dent à gauche */}
                      <div className="w-full flex-1 min-w-0 flex flex-col gap-3 sm:gap-4">
                        <div className="w-full flex items-center justify-start gap-1.5 sm:gap-2 flex-wrap">
                          {toothNum !== "__GENERAL__" &&
                            renderMobileTopToothBadge(
                              toothNum,
                              toothTxList.some(
                                (t) => getTreatmentCategory(t).key === "soin"
                              ) && toothStates[toothNum] !== "termine",
                              () => {
                                setSelectedTooth(toothNum);
                                setShowAllDetails(false);
                                detailMainRef.current?.scrollTo({ top: 0 });
                              }
                            )}
                          {renderToolbarMotifButton(toothNum, toothTxList, "bg-[#d6e4e5] border border-dashed", true)}
                        </div>

                        {toothTables.map((table) => {
                          const isTableUnfinishedSoin =
                            table.treatments.some(
                              (t) => getTreatmentCategory(t).key === "soin"
                            ) && toothStates[toothNum] !== "termine";
                          return (
                            <div
                              key={`detail-tooth-${toothNum}-${table.groupId}`}
                              className={`w-full min-w-0 rounded-2xl border-2 ${
                                isTableUnfinishedSoin ? "border-[#eab308]" : "border-[#b8c3d4]"
                              } bg-white shadow-sm overflow-hidden transition-colors`}
                            >
                              {renderToothTreatmentsTable(toothNum, table.treatments, true, true, table.groupId)}
                              {renderToothActionBar(toothNum, table.treatments, true, table.groupId, true)}
                            </div>
                          );
                        })}

                        {hasToothMedia && (
                          <div data-section="tooth-media-card" className="w-full">
                            {renderToothMediaGrid(
                              toothPhotos,
                              toothRadios,
                              "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3",
                              undefined,
                              true
                            )}
                          </div>
                        )}
                      </div>

                      {/* Grand numéro de la dent uniquement à droite (sans image de dent) */}
                      <div className="hidden md:flex md:w-[196px] lg:w-[228px] shrink-0 flex-col items-center justify-start pt-1">
                        {toothNum !== "__GENERAL__" && (() => {
                          const surgeryTx = toothTxList.find(
                            (t) => getTreatmentCategory(t).key === "chirurgie"
                          );
                          const isToothExtracted =
                            Boolean(surgeryTx) ||
                            (toothTxList.length === 0 &&
                              toothStates[toothNum] === "absent");
                          const hasSoin = toothTxList.some(
                            (t) => getTreatmentCategory(t).key === "soin"
                          );
                          const isToothUnfinishedSoin =
                            hasSoin && toothStates[toothNum] !== "termine";
                          const dominantCat =
                            toothTxList.length > 0
                              ? getTreatmentCategory(surgeryTx || toothTxList[0])
                              : null;
                          const bigToothColorClass = isToothExtracted
                            ? "text-red-500"
                            : isToothUnfinishedSoin
                              ? "text-[#eab308]"
                              : dominantCat?.key === "prothese"
                                ? "text-emerald-600"
                                : dominantCat?.key === "soin" ||
                                    toothStates[toothNum] === "termine"
                                  ? "text-[#0e7490]"
                                  : dominantCat?.key === "parodontologie"
                                    ? "text-cyan-700"
                                    : dominantCat?.key === "odf"
                                      ? "text-purple-600"
                                      : dominantCat?.key === "autre"
                                        ? "text-[#0e7490]"
                                        : "text-[#0e7490]";

                          return (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTooth(toothNum);
                                setShowAllDetails(false);
                                detailMainRef.current?.scrollTo({ top: 0 });
                              }}
                              title={`Ouvrir la dent ${toothNum}`}
                              aria-label={`Ouvrir la dent ${toothNum}`}
                              className={`text-[96px] lg:text-[116px] font-black font-stylish-numbers leading-none tracking-tight ${bigToothColorClass} drop-shadow-[0_4px_16px_rgba(0,0,0,0.32)] select-none tabular-nums cursor-pointer transition-transform duration-150 hover:scale-105 hover:brightness-110 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-2xl px-3 py-1`}
                            >
                              {toothNum}
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })
            ) : selectedTooth ? (() => {
              const emptyToothPhotos = clinicalPhotos.filter((p) =>
                (p.tooth || "").includes(selectedTooth)
              );
              const emptyToothRadios = radiologyList.filter((r) =>
                r.teeth.includes(selectedTooth)
              );
              const hasEmptyToothMedia = emptyToothPhotos.length > 0 || emptyToothRadios.length > 0;
              return (
                <div className="flex flex-col md:flex-row items-stretch md:items-start gap-3 sm:gap-3 md:gap-3 w-full animate-in fade-in duration-150">
                  <div className="w-full flex-1 min-w-0 flex flex-col gap-3 sm:gap-4">
                    <div className="w-full flex items-center justify-start gap-1.5 sm:gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTooth(null);
                          setShowAllDetails(false);
                        }}
                        className={`w-9 h-9 md:w-10 md:h-10 rounded-xl ${appTheme.odontogramDetailBackBtn} text-white border flex items-center justify-center shadow-md transition-all cursor-pointer active:scale-95 shrink-0 group`}
                        title={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
                        aria-label={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
                      >
                        <ArrowLeft
                          size={18}
                          strokeWidth={2.5}
                          className="shrink-0 transition-transform group-hover:-translate-x-0.5"
                        />
                      </button>
                      {selectedTooth !== "__GENERAL__" &&
                        renderMobileTopToothBadge(selectedTooth, false)}
                      {(onAddActForTooth || selectedTooth !== "__GENERAL__") && (
                        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
                          {selectedTooth !== "__GENERAL__" && renderToothMediaActionButtons(selectedTooth, "rounded-xl")}
                          {onAddActForTooth && (
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedTooth === "__GENERAL__") {
                                  onAddActForTooth("", "Autre acte général", "", { forceNewGroup: true });
                                } else {
                                  onAddActForTooth(selectedTooth, "Soin dentaire", "", { forceNewGroup: true });
                                }
                              }}
                              className="h-9 md:h-10 px-2.5 sm:px-3 lg:px-4 rounded-xl border border-[#9bbcd0] hover:border-[#308bbe] bg-[#f4f9fc] hover:bg-[#e4f0f6] text-[#0e4a5f] text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
                            >
                              <Plus size={15} strokeWidth={2.75} className="shrink-0 text-[#308bbe] sm:w-4 sm:h-4" />
                              <span>Ajouter un nouveau acte</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="py-10 px-4 bg-white rounded-2xl border border-dashed border-slate-300 text-center shadow-xs">
                      <p className="text-sm font-semibold text-slate-500">
                        {`Aucun soin enregistré pour la dent #${selectedTooth}.`}
                      </p>
                    </div>

                    {hasEmptyToothMedia && (
                      <div data-section="tooth-media-card" className="w-full">
                        {renderToothMediaGrid(
                          emptyToothPhotos,
                          emptyToothRadios,
                          "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                        )}
                      </div>
                    )}
                  </div>

                  <div
                    className="hidden md:flex md:w-[196px] lg:w-[228px] shrink-0 flex-col items-center justify-start gap-3 pt-1"
                  >
                    {selectedTooth !== "__GENERAL__" && (
                      <>
                        <AnatomicalToothSvg
                          toothNum={selectedTooth}
                          isSelected={false}
                          isCarie={toothStates[selectedTooth] === "carie"}
                          isAbsent={false}
                          isDelabre={toothStates[selectedTooth] === "delabre"}
                          hasTreatments={false}
                          isExtracted={false}
                          categoryKey={null}
                          className="w-36 lg:w-44 h-auto drop-shadow-[0_8px_22px_rgba(0,0,0,0.32)] pointer-events-none select-none"
                        />
                        <span
                          aria-label={`Dent ${selectedTooth}`}
                          data-testid="header-tooth-number"
                          className={`text-[44px] lg:text-[52px] font-black font-stylish-numbers leading-[0.8] tracking-tight ${
                            toothStates[selectedTooth] === "absent" ? "text-red-500" : "text-[#0e7490]"
                          } drop-shadow-[0_2px_6px_rgba(15,23,42,0.22)] select-none tabular-nums mt-1`}
                        >
                          {selectedTooth}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })() : (
              <div className="py-10 px-4 bg-white rounded-2xl border border-dashed border-slate-300 text-center shadow-xs">
                <p className="text-sm font-semibold text-slate-500">
                  Aucune dent traitée enregistrée pour ce patient.
                </p>
              </div>
            )}
          </div>
        </main>
      </div>

      {detailOrderedTreatedTeeth.length > 0 && (
        <footer
          className="sticky bottom-0 z-30 w-full bg-[#cadae7] backdrop-blur-md border-t border-slate-400/40 shadow-[0_-4px_20px_rgba(15,23,42,0.08)] px-4 sm:px-6 py-2.5 shrink-0 select-none"
        >
          <div className="w-full overflow-x-auto no-scrollbar">
            <nav
              ref={footerNavRef}
              aria-label="Dents traitées"
              className="w-max min-w-full max-w-7xl mx-auto flex flex-nowrap items-center justify-center gap-2 sm:gap-3"
            >
              <button
                type="button"
                data-footer-all-teeth="true"
                onClick={() => {
                  setSelectedTooth(null);
                  setShowAllDetails(true);
                  detailMainRef.current?.scrollTo({ top: 0 });
                }}
                aria-pressed={!selectedTooth && showAllDetails}
                title="Tous les dents"
                className={`h-[44px] px-3.5 sm:px-4 rounded-2xl border flex items-center justify-center gap-2 font-bold text-xs sm:text-[13px] transition-all duration-150 active:scale-95 cursor-pointer whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  !selectedTooth && showAllDetails
                    ? "border-[#0e7490] bg-white text-[#0e4f63] ring-2 ring-[#0e7490]/25 shadow-md"
                    : "border-slate-400/50 bg-white/80 hover:bg-white hover:border-[#0e7490]/50 text-slate-800 shadow-xs"
                }`}
              >
                <LayoutGrid className="w-4 h-4 sm:w-[18px] sm:h-[18px] pointer-events-none shrink-0" />
                <span className="tracking-tight whitespace-nowrap pointer-events-none">
                  Tous les dents
                </span>
              </button>

              {detailOrderedTreatedTeeth.map((toothNum) => {
                const toothTxList = treatmentsByTooth.get(toothNum) || [];
                const isImplant = hasImplantTreatment(toothTxList);
                const isCrownOnImplant =
                  isImplant &&
                  (hasCrownOnImplantTreatment(toothTxList) ||
                    crownOnImplantTeethSet.has(toothNum));
                const surgeryTx = toothTxList.find(
                  (t) => getTreatmentCategory(t).key === "chirurgie"
                );
                const protheseTx = toothTxList.find(
                  (t) => getTreatmentCategory(t).key === "prothese"
                );
                const isExtracted = Boolean(surgeryTx) && !isImplant;
                const dominantCategory =
                  toothTxList.length > 0
                    ? getTreatmentCategory(
                        isImplant
                          ? protheseTx ||
                              toothTxList.find((t) => hasImplantTreatment([t])) ||
                              toothTxList[0]
                          : surgeryTx || protheseTx || toothTxList[0]
                      )
                    : null;
                const showFooterProtheseCrown =
                  shouldShowProtheseCrownVisual(toothTxList);
                const isFooterPreparedCrown =
                  !isImplant &&
                  !isExtracted &&
                  hasCrownPreparationTreatment(toothTxList);
                const footerCrownCategoryKey: ToothClinicalCategoryKey | null =
                  toothTxList.length === 0
                    ? null
                    : isImplant
                    ? "prothese"
                    : surgeryTx
                    ? "chirurgie"
                    : showFooterProtheseCrown
                    ? "prothese"
                    : isFooterPreparedCrown
                    ? null
                    : dominantCategory?.key === "soin"
                    ? hasDefinitiveSoinTreatment(
                        toothTxList,
                        (t) => getTreatmentCategory(t).key === "soin"
                      )
                      ? "soin"
                      : null
                    : dominantCategory?.key === "prothese"
                    ? null
                    : ((dominantCategory?.key as ToothClinicalCategoryKey) || null);
                const isActive = selectedTooth === toothNum;

                return (
                  <button
                    key={`footer-tooth-${toothNum}`}
                    data-footer-tooth={toothNum}
                    type="button"
                    onClick={() => {
                      setSelectedTooth(toothNum);
                      setShowAllDetails(false);
                    }}
                    aria-pressed={isActive}
                    title={`Dent ${toothNum}`}
                    className={`h-[44px] min-w-[68px] sm:min-w-[76px] px-3 rounded-2xl border flex items-center justify-center gap-1.5 transition-all duration-150 active:scale-95 cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${
                      isActive
                        ? "border-blue-500 bg-white text-[#082442] ring-2 ring-blue-500/30 shadow-md"
                        : "border-slate-400/60 bg-white/70 hover:bg-white hover:border-slate-400 text-slate-800 shadow-xs"
                    }`}
                  >
                    <AnatomicalToothSvg
                      toothNum={toothNum}
                      isSelected={isActive}
                      hasTreatments={true}
                      isImplant={isImplant}
                      isCrownOnImplant={isCrownOnImplant}
                      isPreparedCrown={isFooterPreparedCrown}
                      isExtracted={isExtracted}
                      extractionType={
                        isExtracted
                          ? getExtractionTypeFromTreatments(toothTxList)
                          : null
                      }
                      isRootTreated={hasEndoRootTreatment(toothTxList)}
                      isCanalsMedicated={hasMedicatedCanalsTreatment(toothTxList)}
                      isCanalsPrepared={hasPreparedCanalsTreatment(toothTxList)}
                      isPulpotec={hasPulpotecTreatment(toothTxList)}
                      isTemporaryDressing={hasTemporaryDressingTreatment(toothTxList)}
                      isOpenTooth={hasOpenToothTreatment(toothTxList)}
                      isAccessCavity={hasAccessCavityTreatment(toothTxList)}
                      isDefinitiveFilled={hasDefinitiveSoinTreatment(
                        toothTxList,
                        (t) => getTreatmentCategory(t).key === "soin"
                      )}
                      isAmalgamFilled={hasAmalgamFillingTreatment(toothTxList)}
                      isCustomMaterialFilled={hasCustomMaterialFillingTreatment(toothTxList)}
                      isComplexComposite={hasComplexCompositeTreatment(toothTxList)}
                      isOnlay={hasOnlayTreatment(toothTxList)}
                      isOverlay={hasOverlayTreatment(toothTxList)}
                      isTenonPost={hasTenonPostTreatment(toothTxList)}
                      coiffageKind={getCoiffagePulpaireKind(toothTxList)}
                      hasCoiffagePulpaire={getCoiffagePulpaireKind(toothTxList) !== null}
                      isInlayCore={hasInlayCoreTreatment(toothTxList)}
                      isProvisionalCrown={hasProvisionalCrownTreatment(toothTxList)}
                      categoryKey={footerCrownCategoryKey}
                      className="w-5 h-6 pointer-events-none shrink-0"
                    />
                    <span className="font-mono text-xs sm:text-[13px] font-black leading-none tabular-nums pointer-events-none">
                      {toothNum}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </footer>
      )}
    </div>
  ) : null;

  const mobileFullScreenOverlay = isMobileOpen ? (
    <div
      dir="ltr"
      style={{ top: "var(--app-header-height, 74px)" }}
      className="md:hidden fixed inset-x-0 bottom-0 z-[85] flex flex-col overflow-hidden select-auto bg-gradient-to-br from-[#d3dfe9] via-[#e2eaf2] to-[#ccd9e6] animate-in fade-in duration-150"
    >
      {/* Barre supérieure fixe mobile : Soins dentaire et exo */}
      <header className="sticky top-0 z-30 w-full bg-[#37748c] border-b border-slate-700/70 shadow-md px-2.5 py-2 shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onCloseMobile?.()}
            className="w-9 h-9 rounded-xl bg-red-600/90 hover:bg-red-600 text-white border border-white/20 flex items-center justify-center shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
            title="Fermer"
            aria-label="Fermer"
          >
            <X size={18} strokeWidth={2.5} />
          </button>

          <div className="min-w-0">
            <h2 className="text-xs font-black text-white uppercase tracking-wider leading-tight truncate">
              Soins dentaire et exo
            </h2>
            <p className="text-[11px] font-semibold text-sky-200 truncate">
              {patient.full_name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {detailEntries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedTooth(null);
                setShowAllDetails(true);
              }}
              className="h-9 px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0"
              title="Ouvrir le détail complet des soins"
            >
              <span>Détail</span>
            </button>
          )}
        </div>
      </header>

      {/* Contenu principal mobile : Odontogramme + Liste des soins et extractions */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden touch-pan-y p-2.5 space-y-3 bg-gradient-to-br from-[#d3dfe9] via-[#e2eaf2] to-[#ccd9e6] pb-20">
        <div className={`${genderPalette.odontogramCardClass} rounded-2xl overflow-hidden border-2 p-2.5 space-y-3 w-full max-w-full min-w-0`}>
          {odontogramCardBody}
        </div>

        {detailEntries.length > 0 ? (
          <div className="w-full max-w-full space-y-3">
            {detailEntries.map((entry) => {
              const toothNum = entry.key;
              const toothTxList = getTreatmentsForTooth(toothNum);
              const toothTables = splitToothTreatmentsIntoTables(toothTxList);
              const toothPhotos = clinicalPhotos.filter((p) =>
                (p.tooth || "").includes(toothNum)
              );
              const toothRadios = radiologyList.filter((r) =>
                r.teeth.includes(toothNum)
              );
              const hasToothMedia =
                toothPhotos.length > 0 || toothRadios.length > 0;
              return (
                <div
                  key={`mobile-odontogram-tooth-${toothNum}`}
                  className="flex flex-col gap-2.5 w-full"
                >
                  {toothTables.map((table) => {
                    const isTableUnfinishedSoin =
                      table.treatments.some(
                        (t) => getTreatmentCategory(t).key === "soin"
                      ) && toothStates[toothNum] !== "termine";
                    return (
                      <div
                        key={`mobile-odontogram-tooth-${toothNum}-${table.groupId}`}
                        className={`w-full min-w-0 rounded-2xl border-2 ${
                          isTableUnfinishedSoin
                            ? "border-[#eab308]"
                            : "border-[#b8c3d4]"
                        } bg-white shadow-sm overflow-hidden transition-colors`}
                      >
                        {renderToothTreatmentsTable(toothNum, table.treatments, true, false, table.groupId)}
                        {renderToothActionBar(
                          toothNum,
                          table.treatments,
                          true,
                          table.groupId
                        )}
                      </div>
                    );
                  })}
                  {hasToothMedia && (
                    <div data-section="tooth-media-card" className="w-full">
                      {renderToothMediaGrid(
                        toothPhotos,
                        toothRadios,
                        "grid-cols-2 gap-2.5",
                        2
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 px-4 bg-white rounded-2xl border border-dashed border-slate-300 text-center shadow-xs space-y-3">
            <p className="text-xs font-bold text-slate-500">
              Aucun soin dentaire ou extraction enregistré pour ce patient.
            </p>
          </div>
        )}
      </main>
    </div>
  ) : null;

  return (
    <>
      <div
        className={`hidden md:flex md:flex-col md:min-h-[502px] ${genderPalette.odontogramCardClass} rounded-2xl sm:rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border-2 p-2.5 sm:px-5 sm:py-3.5 space-y-3 sm:space-y-4 md:space-y-0 md:gap-2.5 w-full max-w-full min-w-0`}
      >
        {odontogramCardBody}
      </div>
      {mobileFullScreenOverlay &&
        (typeof document !== "undefined"
          ? createPortal(mobileFullScreenOverlay, document.body)
          : mobileFullScreenOverlay)}
      {fullScreenDetailsOverlay &&
        (typeof document !== "undefined"
          ? createPortal(fullScreenDetailsOverlay, document.body)
          : fullScreenDetailsOverlay)}

      {/* =========================================================================
          3. MODAL : AJOUTER UNE PHOTO CLINIQUE
          ========================================================================= */}
      {isAddPhotoModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div dir={isRtl ? "rtl" : "ltr"} className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
                  <Images size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">
                    {l === "ar" ? "إضافة صور سريرية" : l === "en" ? "Add Clinical Photos" : "Ajouter des photos cliniques"}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {l === "ar" ? "المريض:" : l === "en" ? "Patient:" : "Patient :"} {patient.full_name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddPhotoModalOpen(false);
                  setNewPhotoDataUrls([]);
                  setNewPhotoNote("");
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddPhotoSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                {newPhotoDataUrls.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-emerald-50/70 border border-emerald-100 px-3 py-2 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-emerald-600 text-white shadow-2xs">
                          {newPhotoDataUrls.length}
                        </span>
                        <span className="text-xs font-bold text-emerald-900">
                          {l === "ar"
                            ? newPhotoDataUrls.length > 1 ? "صور محددة" : "صورة محددة"
                            : l === "en"
                            ? newPhotoDataUrls.length > 1 ? "Photos selected" : "Photo selected"
                            : newPhotoDataUrls.length > 1 ? "Photos sélectionnées" : "Photo sélectionnée"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const urls = await pickImagesForChannel(
                              "photos",
                              l === "ar" ? "استيراد صور سريرية" : l === "en" ? "Import clinical photos" : "Importer des photos cliniques",
                              photoModalFileInputRef
                            );
                            if (urls && urls.length > 0) {
                              setNewPhotoDataUrls((prev) => [...prev, ...urls]);
                            }
                          }}
                          className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <Plus size={14} />
                          <span>{l === "ar" ? "إضافة +" : l === "en" ? "Add +" : "Ajouter +"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setNewPhotoDataUrls([])}
                          className="px-2.5 py-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                          title={l === "ar" ? "إلغاء التحديد" : l === "en" ? "Reset selection" : "Réinitialiser la sélection"}
                        >
                          {l === "ar" ? "مسح الكل" : l === "en" ? "Clear all" : "Tout effacer"}
                        </button>
                      </div>
                    </div>

                    {newPhotoDataUrls.length === 1 ? (
                      <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500/40 bg-slate-900 h-56 flex items-center justify-center group">
                        <img
                          src={newPhotoDataUrls[0]}
                          alt={l === "ar" ? "معاينة" : l === "en" ? "Preview" : "Prévisualisation"}
                          className="w-full h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => setNewPhotoDataUrls([])}
                          className="absolute top-2.5 right-2.5 px-3 py-1.5 bg-black/70 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
                          title={l === "ar" ? "حذف الصورة" : l === "en" ? "Remove photo" : "Supprimer la photo"}
                        >
                          <Trash2 size={14} />
                          <span>{l === "ar" ? "إزالة" : l === "en" ? "Remove" : "Retirer"}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto p-2 bg-slate-100/70 rounded-2xl border border-slate-200">
                        {newPhotoDataUrls.map((url, idx) => (
                          <div
                            key={idx}
                            className="relative h-28 rounded-xl overflow-hidden border border-slate-200 group bg-slate-900 flex items-center justify-center shadow-2xs"
                          >
                            <img
                              src={url}
                              alt={`${l === "ar" ? "صورة" : "Photo"} ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold font-mono bg-black/75 text-white shadow-xs">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemovePhotoFromBatch(idx)}
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer shadow-md"
                              title={l === "ar" ? "إزالة هذه الصورة" : l === "en" ? "Remove this photo" : "Retirer cette photo"}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const urls = await pickImagesForChannel(
                          "photos",
                          l === "ar" ? "استيراد صور سريرية" : l === "en" ? "Import clinical photos" : "Importer des photos cliniques",
                          photoModalFileInputRef
                        );
                        if (urls && urls.length > 0) {
                          setNewPhotoDataUrls((prev) => [...prev, ...urls]);
                        }
                      }}
                      className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-2xl bg-emerald-50/40 hover:bg-emerald-50/80 cursor-pointer transition-all text-center group active:scale-95"
                    >
                      <Upload size={32} className="text-emerald-600 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-sm font-black text-emerald-800">
                        {l === "ar" ? "استيراد صور" : l === "en" ? "Import photos" : "Importer des photos"}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-1 font-medium">
                        {l === "ar"
                          ? "اختر صورة أو أكثر (JPG, PNG, HEIC)"
                          : l === "en"
                          ? "Select one or more photos (JPG, PNG, HEIC)"
                          : "Sélectionnez une ou plusieurs photos (JPG, PNG, HEIC)"}
                      </span>
                    </button>

                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-teal-300 hover:border-teal-500 rounded-2xl bg-teal-50/40 hover:bg-teal-50/80 cursor-pointer transition-all text-center group active:scale-95">
                      <Camera size={32} className="text-teal-600 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-sm font-black text-teal-800">
                        {l === "ar" ? "التقاط صورة" : l === "en" ? "Take a photo" : "Prendre une photo"}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-1 font-medium">
                        {l === "ar" ? "كاميرا / هاتف" : l === "en" ? "Camera / Smartphone" : "Caméra / Smartphone"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          handlePhotoFilesSelected(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddPhotoModalOpen(false);
                    setNewPhotoDataUrls([]);
                    setNewPhotoNote("");
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {l === "ar" ? "إلغاء" : l === "en" ? "Cancel" : "Annuler"}
                </button>
                <button
                  type="submit"
                  disabled={newPhotoDataUrls.length === 0 || isUploadingPhoto}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer"
                >
                  {isUploadingPhoto ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>
                        {photoUploadProgress
                          ? (l === "ar"
                              ? `جاري الحفظ (${photoUploadProgress.current}/${photoUploadProgress.total})...`
                              : l === "en"
                              ? `Saving (${photoUploadProgress.current}/${photoUploadProgress.total})...`
                              : `Enregistrement (${photoUploadProgress.current}/${photoUploadProgress.total})...`)
                          : (l === "ar" ? "جاري الحفظ..." : l === "en" ? "Saving..." : "Enregistrement...")}
                      </span>
                    </>
                  ) : (
                    <span>
                      {newPhotoDataUrls.length > 1
                        ? (l === "ar"
                            ? `حفظ ${newPhotoDataUrls.length} صور`
                            : l === "en"
                            ? `Save ${newPhotoDataUrls.length} photos`
                            : `Enregistrer les ${newPhotoDataUrls.length} photos`)
                        : (l === "ar" ? "حفظ الصورة" : l === "en" ? "Save photo" : "Enregistrer la photo")}
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          4. MODAL : AJOUTER UN EXAMEN RADIOLOGIQUE (SUPPORT MULTI-RADIOS)
          ========================================================================= */}
      {isAddRadioModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
          <div dir={isRtl ? "rtl" : "ltr"} className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-100 to-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shadow-slate-900/20">
                  <Scan size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">
                    {l === "ar" ? "إضافة صور أشعة" : l === "en" ? "Add Radiology Images" : "Ajouter des examens radiologiques"}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {l === "ar" ? "المريض:" : l === "en" ? "Patient:" : "Patient :"} {patient.full_name} {selectedTooth ? `• ${l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"} #${selectedTooth}` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddRadioModalOpen(false);
                  setNewRadioDataUrls([]);
                  setNewRadioObservation("");
                  setNewRadioPrice(0);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddRadioSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                {newRadioDataUrls.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-slate-100 border border-slate-200 px-3 py-2 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-slate-900 text-white shadow-2xs">
                          {newRadioDataUrls.length}
                        </span>
                        <span className="text-xs font-bold text-slate-800">
                          {l === "ar"
                            ? newRadioDataUrls.length > 1 ? "صور أشعة محددة" : "صورة أشعة محددة"
                            : l === "en"
                            ? newRadioDataUrls.length > 1 ? "X-rays selected" : "X-ray selected"
                            : newRadioDataUrls.length > 1 ? "Radios sélectionnées" : "Radio sélectionnée"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const urls = await pickImagesForChannel(
                              "radios",
                              l === "ar" ? "استيراد صور الأشعة" : l === "en" ? "Import radiology images" : "Importer des clichés radiologiques",
                              radioModalFileInputRef
                            );
                            if (urls && urls.length > 0) {
                              setNewRadioDataUrls((prev) => [...prev, ...urls]);
                            }
                          }}
                          className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <Plus size={14} />
                          <span>{l === "ar" ? "إضافة +" : l === "en" ? "Add +" : "Ajouter +"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setNewRadioDataUrls([])}
                          className="px-2.5 py-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                          title={l === "ar" ? "إلغاء التحديد" : l === "en" ? "Reset selection" : "Réinitialiser la sélection"}
                        >
                          {l === "ar" ? "مسح الكل" : l === "en" ? "Clear all" : "Tout effacer"}
                        </button>
                      </div>
                    </div>

                    {newRadioDataUrls.length === 1 ? (
                      <div className="relative rounded-2xl overflow-hidden border-2 border-slate-800 bg-slate-950 h-60 flex items-center justify-center group">
                        <img
                          src={newRadioDataUrls[0]}
                          alt={l === "ar" ? "صورة أشعة" : l === "en" ? "X-ray image" : "Cliché radio"}
                          className="w-full h-full object-contain filter contrast-125"
                        />
                        <button
                          type="button"
                          onClick={() => setNewRadioDataUrls([])}
                          className="absolute top-2.5 right-2.5 px-3 py-1.5 bg-black/70 hover:bg-rose-600 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shadow-md"
                          title={l === "ar" ? "حذف الأشعة" : l === "en" ? "Remove X-ray" : "Supprimer la radio"}
                        >
                          <Trash2 size={14} />
                          <span>{l === "ar" ? "إزالة" : l === "en" ? "Remove" : "Retirer"}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto p-2 bg-slate-950 rounded-2xl border border-slate-800">
                        {newRadioDataUrls.map((url, idx) => (
                          <div
                            key={idx}
                            className="relative h-28 rounded-xl overflow-hidden border border-slate-800 group bg-slate-950 flex items-center justify-center shadow-2xs"
                          >
                            <img
                              src={url}
                              alt={`${l === "ar" ? "أشعة" : l === "en" ? "X-Ray" : "Radio"} ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform filter contrast-125"
                            />
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold font-mono bg-black/75 text-white shadow-xs">
                              #{idx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveRadioFromBatch(idx)}
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-black/80 hover:bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
                              title={l === "ar" ? "إزالة هذه الأشعة" : l === "en" ? "Remove this X-ray" : "Retirer ce cliché"}
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const urls = await pickImagesForChannel(
                          "radios",
                          l === "ar" ? "استيراد صور الأشعة" : l === "en" ? "Import radiology images" : "Importer des clichés radiologiques",
                          radioModalFileInputRef
                        );
                        if (urls && urls.length > 0) {
                          setNewRadioDataUrls((prev) => [...prev, ...urls]);
                        }
                      }}
                      className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-slate-600 rounded-2xl bg-slate-50/70 hover:bg-slate-100 cursor-pointer transition-all text-center group active:scale-95"
                    >
                      <Upload size={32} className="text-slate-800 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-sm font-black text-slate-900">
                        {l === "ar" ? "استيراد صور أشعة (متعددة)" : l === "en" ? "Import X-rays (multiple)" : "Importer des clichés (multiples)"}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-1">
                        {l === "ar"
                          ? "اختر صورة أشعة أو أكثر (JPG, PNG, DICOM)"
                          : l === "en"
                          ? "Select one or more X-rays (JPG, PNG, DICOM)"
                          : "Sélectionnez une ou plusieurs radios (JPG, PNG, DICOM)"}
                      </span>
                    </button>

                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-slate-600 rounded-2xl bg-slate-50/70 hover:bg-slate-100 cursor-pointer transition-all text-center group active:scale-95">
                      <Camera size={32} className="text-slate-800 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-sm font-black text-slate-900">
                        {l === "ar" ? "تصوير صورة أشعة" : l === "en" ? "Take X-ray photo" : "Prendre photo de radio"}
                      </span>
                      <span className="text-[11px] text-slate-500 mt-1">
                        {l === "ar" ? "عارض الأشعة / الشاشة" : l === "en" ? "Lightbox / Screen" : "Négatoscope / Écran"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          handleRadioFilesSelected(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddRadioModalOpen(false);
                    setNewRadioDataUrls([]);
                    setNewRadioObservation("");
                    setNewRadioPrice(0);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {l === "ar" ? "إلغاء" : l === "en" ? "Cancel" : "Annuler"}
                </button>
                <button
                  type="submit"
                  disabled={newRadioDataUrls.length === 0 || isUploadingRadio}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-slate-900/20 flex items-center gap-1.5 cursor-pointer"
                >
                  {isUploadingRadio ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>
                        {radioUploadProgress
                          ? (l === "ar"
                              ? `جاري الحفظ (${radioUploadProgress.current}/${radioUploadProgress.total})...`
                              : l === "en"
                              ? `Saving (${radioUploadProgress.current}/${radioUploadProgress.total})...`
                              : `Enregistrement (${radioUploadProgress.current}/${radioUploadProgress.total})...`)
                          : (l === "ar" ? "جاري الحفظ..." : l === "en" ? "Saving..." : "Enregistrement...")}
                      </span>
                    </>
                  ) : (
                    <span>
                      {newRadioDataUrls.length > 1
                        ? (l === "ar"
                            ? `حفظ ${newRadioDataUrls.length} صور أشعة`
                            : l === "en"
                            ? `Save ${newRadioDataUrls.length} X-rays`
                            : `Enregistrer les ${newRadioDataUrls.length} radios`)
                        : (l === "ar" ? "حفظ الأشعة" : l === "en" ? "Save X-ray" : "Enregistrer la radio")}
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          5. MODAL LIGHTBOX FENÊTRE MOYENNE (PHOTOS & RADIOS)
          ========================================================================= */}
      {lightboxItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-lightbox="true"
            className="fixed inset-0 z-[99999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 cursor-pointer select-none"
            onClick={closeLightbox}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-4xl bg-slate-950 rounded-2xl border border-white/15 shadow-2xl overflow-hidden flex flex-col cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Barre supérieure sans titre : outils à gauche séparés par un trait vertical, date au centre, bouton fermer (X) à droite */}
              <div
                className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 text-white border-b border-white/10 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Outils à gauche séparés par des lignes verticales */}
                <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                  {/* Mode Négatif (icône émoji) */}
                  <button
                    type="button"
                    onClick={() => setLightboxNegative((prev) => !prev)}
                    className={`w-9 h-9 rounded-xl transition-colors cursor-pointer flex items-center justify-center border ${
                      lightboxNegative
                        ? "bg-amber-400 text-slate-900 border-amber-300 shadow-md"
                        : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                    }`}
                    title={l === "ar" ? "الوضع السلبي" : l === "en" ? "Negative mode" : "Mode négatif"}
                    aria-label={l === "ar" ? "الوضع السلبي" : l === "en" ? "Negative mode" : "Mode négatif"}
                  >
                    <span className="text-base leading-none" aria-hidden="true">
                      🌓
                    </span>
                  </button>

                  <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={handleRotateLightboxImage}
                    className="w-9 h-9 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                    title={l === "ar" ? "تدوير 90 درجة" : l === "en" ? "Rotate 90°" : "Pivoter de 90°"}
                    aria-label={l === "ar" ? "تدوير 90 درجة" : l === "en" ? "Rotate 90°" : "Pivoter de 90°"}
                  >
                    <RotateCw size={16} />
                  </button>

                  {lightboxItem.id && (
                    <>
                      <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteDialog({
                            id: lightboxItem.id!,
                            type: lightboxItem.type === "radiology" ? "radiology" : "photo",
                            label:
                              lightboxItem.type === "radiology"
                                ? (l === "ar" ? "صورة الأشعة هذه" : l === "en" ? "this X-ray" : "ce cliché radiologique")
                                : (l === "ar" ? "هذه الصورة" : l === "en" ? "this photo" : "cette photo"),
                          });
                        }}
                        className="w-9 h-9 bg-white/10 hover:bg-rose-600 text-rose-300 hover:text-white border border-white/20 hover:border-rose-500 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                        title={
                          lightboxItem.type === "radiology"
                            ? (l === "ar" ? "حذف الأشعة" : l === "en" ? "Delete X-ray" : "Supprimer la radio")
                            : (l === "ar" ? "حذف الصورة" : l === "en" ? "Delete photo" : "Supprimer la photo")
                        }
                        aria-label={
                          lightboxItem.type === "radiology"
                            ? (l === "ar" ? "حذف الأشعة" : l === "en" ? "Delete X-ray" : "Supprimer la radio")
                            : (l === "ar" ? "حذف الصورة" : l === "en" ? "Delete photo" : "Supprimer la photo")
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex-1 flex items-center justify-center min-w-0">
                  {lightboxItem.date && (() => {
                    const formattedDate = formatDisplayDate(lightboxItem.date, l);
                    const elapsedLabel = formatElapsedSince(lightboxItem.date, l);
                    return (
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono text-white/85 tabular-nums whitespace-nowrap">
                          {formattedDate}
                        </span>
                        {elapsedLabel && (
                          <>
                            <span className="h-4 w-px bg-white/40 shrink-0" aria-hidden="true" />
                            <span className="text-xs font-medium text-white/75 whitespace-nowrap">
                              {elapsedLabel}
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={closeLightbox}
                    className="w-9 h-9 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-colors cursor-pointer flex items-center justify-center shadow-md"
                    title={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
                    aria-label={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Zone d'affichage de l'image : cliquer hors du cadre de l'image ferme la fenêtre */}
              <div
                className="h-[400px] sm:h-[520px] max-h-[72vh] w-full flex items-center justify-center overflow-hidden relative cursor-pointer bg-slate-950"
                onClick={closeLightbox}
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchStartXRef.current === null) return;
                  const touchEndX = e.changedTouches[0].clientX;
                  const diff = touchStartXRef.current - touchEndX;
                  if (Math.abs(diff) > 50) {
                    if (diff > 0) {
                      navigateLightbox("next");
                    } else {
                      navigateLightbox("prev");
                    }
                  }
                  touchStartXRef.current = null;
                }}
              >
                {/* Bouton Flèche Gauche (Image Précédente) */}
                {lightboxGallery.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateLightbox("prev");
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md border border-white/25 transition-colors shadow-xl cursor-pointer"
                    title={l === "ar" ? "الصورة السابقة" : l === "en" ? "Previous photo" : "Photo précédente"}
                  >
                    <ChevronLeft size={24} />
                  </button>
                )}

                <img
                  src={lightboxItem.url}
                  alt={l === "ar" ? "معاينة" : l === "en" ? "Preview" : "Visualisation"}
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    transform: lightboxRotate !== 0 ? `rotate(${lightboxRotate}deg)` : undefined,
                    filter: lightboxNegative ? "invert(1) contrast(1.2)" : undefined,
                  }}
                  className={`${
                    lightboxRotate % 180 !== 0
                      ? "max-w-[380px] sm:max-w-[500px] max-h-[860px] w-auto h-auto object-contain"
                      : "w-full h-full object-cover"
                  } select-none cursor-default`}
                />

                {lightboxGallery.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateLightbox("next");
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md border border-white/25 transition-colors shadow-xl cursor-pointer"
                    title={l === "ar" ? "الصورة التالية" : l === "en" ? "Next photo" : "Photo suivante"}
                  >
                    <ChevronRight size={24} />
                  </button>
                )}

                {lightboxItem.observation && (
                  <div
                    dir={isRtl ? "rtl" : "ltr"}
                    className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 bg-black/75 backdrop-blur-md text-white px-3 py-1.5 rounded-xl border border-white/15 text-xs max-w-lg cursor-default"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="font-bold text-amber-300">
                      {l === "ar" ? "ملاحظة: " : l === "en" ? "Observation: " : "Observation : "}
                    </span>
                    <span>{lightboxItem.observation}</span>
                  </div>
                )}
              </div>

              {/* Bande de miniatures */}
              {lightboxGallery.length > 1 && (
                <div
                  className="h-16 flex items-center justify-center gap-2 px-3 py-2 border-t border-white/10 bg-slate-900/70 overflow-x-auto max-w-full shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {lightboxGallery.map((item, idx) => {
                    const isActive = idx === lightboxIndex;
                    const thumbRot = getPhotoRotation(item.id, item.rotation);
                    return (
                      <button
                        key={`thumb-${item.type || "media"}-${item.id || "item"}-${idx}`}
                        type="button"
                        onClick={() => {
                          setLightboxIndex(idx);
                          setLightboxItem(item);
                          setLightboxRotate(getPhotoRotation(item.id, item.rotation));
                          setLightboxNegative(false);
                        }}
                        className={`relative w-11 h-11 rounded-lg overflow-hidden transition-opacity duration-150 cursor-pointer shrink-0 border-2 ${
                          isActive
                            ? "ring-2 ring-emerald-400 border-white shadow-lg opacity-100"
                            : "border-white/30 opacity-50 hover:opacity-90"
                        }`}
                        title={`${idx + 1}/${lightboxGallery.length}`}
                      >
                        <img
                          src={item.url}
                          alt=""
                          style={
                            thumbRot !== 0
                              ? { transform: `rotate(${thumbRot}deg)` }
                              : undefined
                          }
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
          </div>,
          document.body
        )}

      {/* =========================================================================
          6. MODAL : CONFIRMATION DE SUPPRESSION
          ========================================================================= */}
      {confirmDeleteDialog &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[100001] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div dir={isRtl ? "rtl" : "ltr"} className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-100 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">
                  {confirmDeleteDialog.type === "photo"
                    ? (l === "ar" ? "حذف الصورة؟" : l === "en" ? "Delete photo?" : "Supprimer la photo ?")
                    : (l === "ar" ? "حذف صورة الأشعة؟" : l === "en" ? "Delete X-ray?" : "Supprimer la radio ?")}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {l === "ar"
                    ? `هل أنت متأكد أنك تريد حذف ${confirmDeleteDialog.label}؟ لا يمكن التراجع عن هذا الإجراء.`
                    : l === "en"
                    ? `Are you sure you want to delete ${confirmDeleteDialog.label}? This action is irreversible.`
                    : `Êtes-vous sûr de vouloir supprimer ${confirmDeleteDialog.label} ? Cette action est irréversible.`}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteDialog(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {l === "ar" ? "إلغاء" : l === "en" ? "Cancel" : "Annuler"}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteItemConfirmed}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-rose-500/20 cursor-pointer"
                >
                  {l === "ar" ? "حذف" : l === "en" ? "Delete" : "Supprimer"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Modal pour modifier l'acte sur la dent sélectionnée (acte, observation, date, prix) */}
      {selectedTreatmentForEdit && (
        <AddChirurgieModal
          isOpen={!!selectedTreatmentForEdit}
          onClose={() => setSelectedTreatmentForEdit(null)}
          patient={patient}
          treatments={treatments}
          lang={l}
          initialTreatment={selectedTreatmentForEdit}
          onUpdatePatient={onUpdatePatient}
          onUpdateTreatment={async (updated) => {
            if (onUpdateTreatment) {
              await onUpdateTreatment({
                ...updated,
                updatedAt: new Date().toISOString(),
              });
            }
            const nextKeys = extractToothKeys(updated);
            if (
              selectedTooth &&
              nextKeys.length === 1 &&
              nextKeys[0] !== selectedTooth &&
              !nextKeys.includes(selectedTooth)
            ) {
              const prevKeys = extractToothKeys(selectedTreatmentForEdit);
              if (prevKeys.includes(selectedTooth)) {
                setSelectedTooth(nextKeys[0]);
              }
            }
          }}
          onDeleteTreatment={async (id) => {
            if (onDeleteTreatment) await onDeleteTreatment(id);
            setSelectedTreatmentForEdit(null);
          }}
          category={
            selectedTreatmentForEdit.type === "Autre acte général"
              ? "Autre acte général"
              : selectedTreatmentForEdit.type === "Urgence" ||
                selectedTreatmentForEdit.type === "Visite" ||
                selectedTreatmentForEdit.type === "Soin dentaire" ||
                selectedTreatmentForEdit.type === "Chirurgie"
              ? selectedTreatmentForEdit.type
              : selectedTreatmentForEdit.type === "Parodontologie" ||
                getTreatmentCategory(selectedTreatmentForEdit).key === "parodontologie"
              ? "Parodontologie"
              : selectedTreatmentForEdit.type || "Soin dentaire"
          }
          lockedDoctorName={lockedDoctorName}
          role={role}
        />
      )}

      {/* Menu contextuel (clic droit) sur une dent */}
      {toothContextMenu &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-tooth-context-menu="true"
            dir={isRtl ? "rtl" : "ltr"}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "fixed",
              left: `${toothContextMenu.x}px`,
              top: `${toothContextMenu.y}px`,
            }}
            className="z-[10050] w-48 rounded-2xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/15 py-1.5 px-1.5 animate-in fade-in zoom-in-95 duration-100"
          >
            <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 mb-1">
              {l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"} #{toothContextMenu.toothNum}
            </div>
            <button
              type="button"
              onClick={() => handleToggleToothState(toothContextMenu.toothNum, "carie")}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                toothStates[toothContextMenu.toothNum] === "carie"
                  ? "bg-slate-900 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`w-3 h-3 rounded-full shrink-0 ${
                    toothStates[toothContextMenu.toothNum] === "carie"
                      ? "bg-white"
                      : "bg-black"
                  }`}
                />
                <span>{l === "ar" ? "سن مسوس" : l === "en" ? "Decayed tooth" : "Dent cariée"}</span>
              </span>
              {toothStates[toothContextMenu.toothNum] === "carie" && <Check size={14} />}
            </button>
            <button
              type="button"
              onClick={() => handleToggleToothState(toothContextMenu.toothNum, "delabre")}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer mt-0.5 ${
                toothStates[toothContextMenu.toothNum] === "delabre"
                  ? "bg-amber-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <svg
                  viewBox="0 0 16 16"
                  className="w-3.5 h-3.5 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M3.5 11.5 C4.2 7.5 5.2 4 7 2 C7.6 1.4 8.4 1.4 9 2 C10.8 4 11.8 7.5 12.5 11.5 Z"
                    fill={toothStates[toothContextMenu.toothNum] === "delabre" ? "#FDE68A" : "#DFC99B"}
                    stroke={toothStates[toothContextMenu.toothNum] === "delabre" ? "#FFFFFF" : "#927446"}
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>{l === "ar" ? "سن متهدم" : l === "en" ? "Broken-down tooth" : "Dent délabrée"}</span>
              </span>
              {toothStates[toothContextMenu.toothNum] === "delabre" && <Check size={14} />}
            </button>
            <button
              type="button"
              onClick={() => handleToggleToothState(toothContextMenu.toothNum, "absent")}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer mt-0.5 ${
                toothStates[toothContextMenu.toothNum] === "absent"
                  ? "bg-slate-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Ban
                  size={14}
                  className={
                    toothStates[toothContextMenu.toothNum] === "absent"
                      ? "text-white"
                      : "text-slate-400"
                  }
                />
                <span>{l === "ar" ? "سن مفقود" : l === "en" ? "Missing tooth" : "Dent absente"}</span>
              </span>
              {toothStates[toothContextMenu.toothNum] === "absent" && <Check size={14} />}
            </button>
          </div>,
          document.body
        )}

      {/* Modal pour modifier le motif de la dent depuis la barre d'outils */}
      {isHeaderMotifModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => {
              if (!isSavingHeaderMotif) {
                setIsHeaderMotifModalOpen(false);
                setHeaderMotifToothNum(null);
              }
            }}
            className="fixed inset-0 z-[100001] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              dir="ltr"
              className="w-full max-w-5xl flex flex-col lg:flex-row items-stretch lg:items-start justify-center gap-4"
            >
              <form
                onSubmit={handleSaveHeaderMotif}
                className="bg-white rounded-3xl lg:max-w-[440px] w-full shrink-0 shadow-2xl border border-slate-200 overflow-hidden"
              >
                <div className="bg-[#0e4466] px-5 py-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-white">
                    <Pencil size={17} strokeWidth={2.3} />
                    <h4 className="text-sm font-black uppercase tracking-wider">
                      {headerMotifToothNum && headerMotifToothNum !== "__GENERAL__"
                        ? `Modifier — Motif (Dent ${headerMotifToothNum})`
                        : "Modifier — Motif"}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSavingHeaderMotif) {
                        setIsHeaderMotifModalOpen(false);
                        setHeaderMotifToothNum(null);
                      }
                    }}
                    className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                    aria-label="Fermer"
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-1.5">
                      Motif
                    </label>
                    <textarea
                      autoFocus
                      rows={3}
                      value={headerMotifDraft}
                      onChange={(e) => setHeaderMotifDraft(e.target.value)}
                      placeholder="Saisir le motif..."
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0e4466] focus:outline-none focus:ring-2 focus:ring-[#0e4466]/15 resize-none transition-all"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div>
                      {headerMotifDraft.trim() !== "" && (
                        <button
                          type="button"
                          onClick={() => setHeaderMotifDraft("")}
                          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          Effacer
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsHeaderMotifModalOpen(false);
                          setHeaderMotifToothNum(null);
                        }}
                        disabled={isSavingHeaderMotif}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingHeaderMotif}
                        className="px-5 py-2 rounded-xl bg-[#0e4466] hover:bg-[#0b3652] text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isSavingHeaderMotif ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Check size={14} strokeWidth={2.5} />
                        )}
                        <span>Enregistrer</span>
                      </button>
                    </div>
                  </div>
                </div>
              </form>

              {(headerMotifOptions.leftMotifs.length > 0 ||
                headerMotifOptions.rightMotifs.length > 0) && (
                <div
                  data-testid="header-motif-options-panel"
                  className={`flex-1 min-w-0 grid gap-3 ${
                    headerMotifOptions.leftMotifs.length > 0 &&
                    headerMotifOptions.rightMotifs.length > 0
                      ? "grid-cols-1 sm:grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  {(
                    [
                      {
                        side: "left" as const,
                        title: headerMotifOptions.leftTitle,
                        motifs: headerMotifOptions.leftMotifs,
                        headerClass: "bg-[#0e7490] text-white border-[#0b5c73]",
                        cardActive: "bg-[#0e7490] text-white ring-2 ring-cyan-200",
                        cardIdle:
                          "bg-white text-slate-900 hover:bg-[#0e7490] hover:text-white",
                      },
                      {
                        side: "right" as const,
                        title: headerMotifOptions.rightTitle,
                        motifs: headerMotifOptions.rightMotifs,
                        headerClass: "bg-[#0e4466] text-white border-[#0a334d]",
                        cardActive: "bg-[#0e4466] text-white ring-2 ring-sky-200",
                        cardIdle:
                          "bg-white text-slate-900 hover:bg-[#0e4466] hover:text-white",
                      },
                    ] as const
                  ).map((col) => {
                    if (col.motifs.length === 0) return null;
                    return (
                      <div
                        key={`header-motif-col-${col.side}`}
                        className="flex flex-col gap-2 min-w-0 max-h-[75vh] overflow-y-auto no-scrollbar"
                      >
                        <div
                          className={`px-4 py-2.5 text-xs sm:text-sm rounded-2xl border-2 shadow-lg font-black uppercase tracking-wider text-center shrink-0 ${col.headerClass}`}
                        >
                          {col.title}
                        </div>
                        <div className="flex flex-col gap-2">
                          {col.motifs.map((motifLabel, idx) => {
                            const isSelected =
                              headerMotifDraft.toLowerCase().trim() ===
                              motifLabel.toLowerCase().trim();
                            return (
                              <button
                                key={`header-motif-opt-${col.side}-${motifLabel}-${idx}`}
                                type="button"
                                onClick={() => {
                                  playOptionClickSound();
                                  setHeaderMotifDraft(motifLabel);
                                }}
                                className={`w-full px-4 py-3 gap-2.5 rounded-2xl border-0 text-left transition-all cursor-pointer flex items-center justify-between shadow-lg active:scale-[0.98] shrink-0 ${
                                  isSelected ? col.cardActive : col.cardIdle
                                }`}
                              >
                                <span className="text-sm sm:text-[15px] font-semibold leading-snug">
                                  {motifLabel}
                                </span>
                                {isSelected && (
                                  <span className="w-5 h-5 rounded-full bg-white text-slate-900 flex items-center justify-center shrink-0 shadow-xs">
                                    <Check size={12} className="stroke-[3]" />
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
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default PatientOdontogramView;
