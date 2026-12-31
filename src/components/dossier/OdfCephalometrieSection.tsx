import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Contrast,
  Eye,
  EyeOff,
  FolderOpen,
  ScanLine,
  Trash2,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ODFAnalysisResult,
  ODFCephalometry,
  ODFLandmark,
  Patient,
  PatientPhoto,
} from "../../types";
import { useOdfTheme } from "../../context/SettingsContext";

export const DEFAULT_ODF_CEPHALOMETRY: ODFCephalometry = {
  photoUrl: "",
  landmarks: [],
  results: [],
  notes: "",
};

interface LandmarkDefinition {
  id: string;
  code: string;
  label: string;
  description: string;
  color: string;
}

const CEPH_LANDMARKS: readonly LandmarkDefinition[] = [
  {
    id: "S",
    code: "S",
    label: "Selle turcique",
    description: "Centre géométrique de la selle turcique",
    color: "#38bdf8",
  },
  {
    id: "N",
    code: "N",
    label: "Nasion",
    description: "Point le plus antérieur de la suture fronto-nasale",
    color: "#38bdf8",
  },
  {
    id: "A",
    code: "A",
    label: "Point A (Maxillaire)",
    description: "Point le plus déclive de la concavité maxillaire antérieure",
    color: "#fbbf24",
  },
  {
    id: "B",
    code: "B",
    label: "Point B (Mandibule)",
    description: "Point le plus déclive de la concavité symphysaire antérieure",
    color: "#34d399",
  },
  {
    id: "Po",
    code: "Po",
    label: "Porion",
    description: "Bord supérieur du conduit auditif externe",
    color: "#a78bfa",
  },
  {
    id: "Or",
    code: "Or",
    label: "Sous-orbitaire",
    description: "Point le plus inférieur du rebord orbitaire",
    color: "#a78bfa",
  },
  {
    id: "Go",
    code: "Go",
    label: "Gonion",
    description: "Point le plus postéro-inférieur de l'angle mandibulaire",
    color: "#fb7185",
  },
  {
    id: "Me",
    code: "Me",
    label: "Menton",
    description: "Point le plus inférieur de la symphyse mentonnière",
    color: "#fb7185",
  },
  {
    id: "Is",
    code: "Is",
    label: "Bord libre I sup.",
    description: "Pointe incisive de l'incisive centrale supérieure",
    color: "#2dd4bf",
  },
  {
    id: "As",
    code: "As",
    label: "Apex I sup.",
    description: "Apex radiculaire de l'incisive centrale supérieure",
    color: "#2dd4bf",
  },
  {
    id: "Ii",
    code: "Ii",
    label: "Bord libre i inf.",
    description: "Pointe incisive de l'incisive centrale inférieure",
    color: "#fb923c",
  },
  {
    id: "Ai",
    code: "Ai",
    label: "Apex i inf.",
    description: "Apex radiculaire de l'incisive centrale inférieure",
    color: "#fb923c",
  },
] as const;

const CEPH_LANDMARK_I18N: Record<
  string,
  { ar: { label: string; description: string }; en: { label: string; description: string } }
> = {
  S: {
    ar: { label: "السرج التركي", description: "المركز الهندسي للسرج التركي" },
    en: { label: "Sella", description: "Geometric center of the sella turcica" },
  },
  N: {
    ar: { label: "الأنفي (Nasion)", description: "أمامي نقطة للدرز الجبهي الأنفي" },
    en: { label: "Nasion", description: "Most anterior point of the frontonasal suture" },
  },
  A: {
    ar: { label: "النقطة A (الفك العلوي)", description: "أعمق نقطة في تقعر الفك العلوي الأمامي" },
    en: { label: "Point A (Maxilla)", description: "Deepest point on the anterior maxillary concavity" },
  },
  B: {
    ar: { label: "النقطة B (الفك السفلي)", description: "أعمق نقطة في تقعر الارتفاق الذقني الأمامي" },
    en: { label: "Point B (Mandible)", description: "Deepest point on the anterior mandibular concavity" },
  },
  Po: {
    ar: { label: "المسمع (Porion)", description: "الحافة العلوية لقناة الأذن الخارجية" },
    en: { label: "Porion", description: "Superior border of the external auditory meatus" },
  },
  Or: {
    ar: { label: "تحت الحجاج", description: "أخفض نقطة في الحافة السفلية للحجاج" },
    en: { label: "Orbitale", description: "Lowest point on the inferior orbital rim" },
  },
  Go: {
    ar: { label: "زاوية الفك (Gonion)", description: "أكثر نقطة خلفية سفلية في زاوية الفك السفلي" },
    en: { label: "Gonion", description: "Most postero-inferior point of the mandibular angle" },
  },
  Me: {
    ar: { label: "الذقن (Menton)", description: "أخفض نقطة في الارتفاق الذقني" },
    en: { label: "Menton", description: "Lowest point on the mandibular symphysis" },
  },
  Is: {
    ar: { label: "الحد القاطع علوي", description: "طرف التاج للقاطعة المركزية العلوية" },
    en: { label: "Upper incisal edge", description: "Incisal tip of the upper central incisor" },
  },
  As: {
    ar: { label: "ذروة القاطعة علوية", description: "ذروة جذر القاطعة المركزية العلوية" },
    en: { label: "Upper apex", description: "Root apex of the upper central incisor" },
  },
  Ii: {
    ar: { label: "الحد القاطع سفلي", description: "طرف التاج للقاطعة المركزية السفلية" },
    en: { label: "Lower incisal edge", description: "Incisal tip of the lower central incisor" },
  },
  Ai: {
    ar: { label: "ذروة القاطعة سفلية", description: "ذروة جذر القاطعة المركزية السفلية" },
    en: { label: "Lower apex", description: "Root apex of the lower central incisor" },
  },
};

function getLandmarkText(
  def: LandmarkDefinition,
  lang: "fr" | "ar" | "en"
): { label: string; description: string } {
  if (lang === "fr") return { label: def.label, description: def.description };
  return CEPH_LANDMARK_I18N[def.id]?.[lang] || {
    label: def.label,
    description: def.description,
  };
}

interface CephPlane {
  from: string;
  to: string;
  color: string;
  dashed?: boolean;
}

const CEPH_PLANES: readonly CephPlane[] = [
  { from: "S", to: "N", color: "#38bdf8" },
  { from: "N", to: "A", color: "#fbbf24" },
  { from: "N", to: "B", color: "#34d399" },
  { from: "Po", to: "Or", color: "#a78bfa", dashed: true },
  { from: "Go", to: "Me", color: "#fb7185" },
  { from: "As", to: "Is", color: "#2dd4bf" },
  { from: "Ai", to: "Ii", color: "#fb923c" },
];

interface AngleRowSpec {
  name: string;
  subtitle: string;
  required: string[];
  norm: string;
  result?: ODFAnalysisResult;
}

interface Vec2 {
  x: number;
  y: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function vec(p1: Vec2, p2: Vec2): Vec2 {
  return { x: p2.x - p1.x, y: p2.y - p1.y };
}

function angleBetween(u: Vec2, v: Vec2): number | null {
  const mu = Math.hypot(u.x, u.y);
  const mv = Math.hypot(v.x, v.y);
  if (mu < 1e-6 || mv < 1e-6) return null;
  const cos = clamp((u.x * v.x + u.y * v.y) / (mu * mv), -1, 1);
  return (Math.acos(cos) * 180) / Math.PI;
}

function signedAngleDeg(u: Vec2, v: Vec2): number | null {
  const mu = Math.hypot(u.x, u.y);
  const mv = Math.hypot(v.x, v.y);
  if (mu < 1e-6 || mv < 1e-6) return null;
  const cross = u.x * v.y - u.y * v.x;
  const dot = u.x * v.x + u.y * v.y;
  return (Math.atan2(cross, dot) * 180) / Math.PI;
}

export function computeCephalometricAnalysis(
  landmarks: ODFLandmark[],
  imageAspect = 4 / 3,
  lang: string = "fr"
): {
  rows: AngleRowSpec[];
  results: ODFAnalysisResult[];
  classification?: "Class I" | "Class II" | "Class III";
  verticalType?: string;
} {
  const l: "fr" | "ar" | "en" =
    lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const safeAspect =
    Number.isFinite(imageAspect) && imageAspect > 0.2 ? imageAspect : 4 / 3;
  const svgHeight = 1000 / safeAspect;

  const pts: Record<string, Vec2> = {};
  landmarks.forEach((lm) => {
    pts[lm.id] = {
      x: (lm.x / 100) * 1000,
      y: (lm.y / 100) * svgHeight,
    };
  });

  const facingSign =
    pts.S && pts.N
      ? pts.N.x >= pts.S.x
        ? 1
        : -1
      : pts.Po && pts.Or
      ? pts.Or.x >= pts.Po.x
        ? 1
        : -1
      : 1;

  const snaRaw =
    pts.S && pts.N && pts.A
      ? angleBetween(vec(pts.N, pts.S), vec(pts.N, pts.A))
      : null;
  const snbRaw =
    pts.S && pts.N && pts.B
      ? angleBetween(vec(pts.N, pts.S), vec(pts.N, pts.B))
      : null;
  const anbRaw = snaRaw !== null && snbRaw !== null ? snaRaw - snbRaw : null;

  const gomeSnRaw =
    pts.S && pts.N && pts.Go && pts.Me
      ? angleBetween(vec(pts.S, pts.N), vec(pts.Go, pts.Me))
      : null;
  const fmaRaw =
    pts.Po && pts.Or && pts.Go && pts.Me
      ? angleBetween(vec(pts.Po, pts.Or), vec(pts.Go, pts.Me))
      : null;
  const fmiaRaw =
    pts.Po && pts.Or && pts.Ii && pts.Ai
      ? angleBetween(vec(pts.Or, pts.Po), vec(pts.Ii, pts.Ai))
      : null;
  const impaRaw =
    pts.Go && pts.Me && pts.Ii && pts.Ai
      ? angleBetween(vec(pts.Me, pts.Go), vec(pts.Ai, pts.Ii))
      : null;

  const iNaSigned =
    pts.N && pts.A && pts.As && pts.Is
      ? signedAngleDeg(vec(pts.N, pts.A), vec(pts.As, pts.Is))
      : null;
  const iNaRaw = iNaSigned !== null ? -facingSign * iNaSigned : null;

  const iNbSigned =
    pts.N && pts.B && pts.Ii && pts.Ai
      ? signedAngleDeg(vec(pts.N, pts.B), vec(pts.Ii, pts.Ai))
      : null;
  const iNbRaw = iNbSigned !== null ? facingSign * iNbSigned : null;

  const interIncRaw =
    pts.As && pts.Is && pts.Ai && pts.Ii
      ? angleBetween(vec(pts.Is, pts.As), vec(pts.Ii, pts.Ai))
      : null;
  const iFrancfortRaw =
    pts.Po && pts.Or && pts.As && pts.Is
      ? angleBetween(vec(pts.Or, pts.Po), vec(pts.As, pts.Is))
      : null;

  let classification: "Class I" | "Class II" | "Class III" | undefined;
  if (anbRaw !== null) {
    if (anbRaw < 0) classification = "Class III";
    else if (anbRaw <= 4) classification = "Class I";
    else classification = "Class II";
  }

  const tr = (fr: string, ar: string, en: string) =>
    l === "ar" ? ar : l === "en" ? en : fr;

  let verticalType: string | undefined;
  const refVertical = fmaRaw ?? (gomeSnRaw !== null ? gomeSnRaw - 7 : null);
  if (fmaRaw !== null) {
    verticalType =
      fmaRaw < 22
        ? tr("Hypodivergent", "نمو عمودي ناقص (Hypodivergent)", "Hypodivergent")
        : fmaRaw <= 28
        ? tr("Normodivergent", "نمو عمودي طبيعي (Normodivergent)", "Normodivergent")
        : tr("Hyperdivergent", "نمو عمودي زائد (Hyperdivergent)", "Hyperdivergent");
  } else if (refVertical !== null && gomeSnRaw !== null) {
    verticalType =
      gomeSnRaw < 28
        ? tr("Hypodivergent", "نمو عمودي ناقص (Hypodivergent)", "Hypodivergent")
        : gomeSnRaw <= 36
        ? tr("Normodivergent", "نمو عمودي طبيعي (Normodivergent)", "Normodivergent")
        : tr("Hyperdivergent", "نمو عمودي زائد (Hyperdivergent)", "Hyperdivergent");
  }

  const makeRes = (
    name: string,
    val: number | null,
    norm: string,
    interpret: (v: number) => string
  ): ODFAnalysisResult | undefined => {
    if (val === null || !Number.isFinite(val)) return undefined;
    const rounded = round1(val);
    return {
      name,
      value: rounded,
      norm,
      interpretation: interpret(rounded),
    };
  };

  const rows: AngleRowSpec[] = [
    {
      name: "SNA",
      subtitle: tr(
        "Position sagittale du maxillaire",
        "الوضع السهمي للفك العلوي",
        "Sagittal maxillary position"
      ),
      required: ["S", "N", "A"],
      norm: "82° ± 2°",
      result: makeRes("SNA", snaRaw, "82° ± 2°", (v) =>
        v < 80
          ? tr("Rétrognathie maxillaire", "تراجع الفك العلوي", "Maxillary retrognathism")
          : v <= 84
          ? tr("Normognathie maxillaire", "وضع طبيعي للفك العلوي", "Normal maxillary position")
          : tr("Prognathie maxillaire", "تقدم الفك العلوي", "Maxillary prognathism")
      ),
    },
    {
      name: "SNB",
      subtitle: tr(
        "Position sagittale de la mandibule",
        "الوضع السهمي للفك السفلي",
        "Sagittal mandibular position"
      ),
      required: ["S", "N", "B"],
      norm: "80° ± 2°",
      result: makeRes("SNB", snbRaw, "80° ± 2°", (v) =>
        v < 78
          ? tr("Rétrognathie mandibulaire", "تراجع الفك السفلي", "Mandibular retrognathism")
          : v <= 82
          ? tr("Normognathie mandibulaire", "وضع طبيعي للفك السفلي", "Normal mandibular position")
          : tr("Prognathie mandibulaire", "تقدم الفك السفلي", "Mandibular prognathism")
      ),
    },
    {
      name: "ANB",
      subtitle: tr(
        "Décalage squelettique sagittal",
        "التفاوت الهيكلي السهمي",
        "Sagittal skeletal discrepancy"
      ),
      required: ["S", "N", "A", "B"],
      norm: "2° ± 2°",
      result: makeRes("ANB", anbRaw, "2° ± 2°", (v) =>
        v < 0
          ? tr("Classe III squelettique", "الصنف III الهيكلي", "Skeletal Class III")
          : v <= 4
          ? tr("Classe I squelettique", "الصنف I الهيكلي", "Skeletal Class I")
          : tr("Classe II squelettique", "الصنف II الهيكلي", "Skeletal Class II")
      ),
    },
    {
      name: "GoMe / SN",
      subtitle: tr(
        "Divergence faciale (Steiner)",
        "التباعد الوجهي (Steiner)",
        "Facial divergence (Steiner)"
      ),
      required: ["S", "N", "Go", "Me"],
      norm: "32° ± 4°",
      result: makeRes("GoMe / SN", gomeSnRaw, "32° ± 4°", (v) =>
        v < 28
          ? tr("Hypodivergent", "نمو عمودي ناقص", "Hypodivergent")
          : v <= 36
          ? tr("Normodivergent", "تباعد طبيعي", "Normodivergent")
          : tr("Hyperdivergent", "نمو عمودي زائد", "Hyperdivergent")
      ),
    },
    {
      name: "FMA",
      subtitle: tr(
        "Francfort / Plan mandibulaire (Tweed)",
        "مستوى فرانكفورت / الفك السفلي (Tweed)",
        "Frankfort / Mandibular plane (Tweed)"
      ),
      required: ["Po", "Or", "Go", "Me"],
      norm: "25° ± 3°",
      result: makeRes("FMA", fmaRaw, "25° ± 3°", (v) =>
        v < 22
          ? tr("Hypodivergent", "نمو عمودي ناقص", "Hypodivergent")
          : v <= 28
          ? tr("Normodivergent", "تباعد طبيعي", "Normodivergent")
          : tr("Hyperdivergent", "نمو عمودي زائد", "Hyperdivergent")
      ),
    },
    {
      name: "FMIA",
      subtitle: tr(
        "Incisive inf. / Francfort (Tweed)",
        "القاطعة السفلية / فرانكفورت (Tweed)",
        "Lower incisor / Frankfort (Tweed)"
      ),
      required: ["Po", "Or", "Ii", "Ai"],
      norm: "65° ± 3°",
      result: makeRes("FMIA", fmiaRaw, "65° ± 3°", (v) =>
        v < 62
          ? tr("Vestibulo-version inf.", "ميلان شفوي سفلي", "Lower proclination")
          : v <= 68
          ? tr("Position normale", "وضع طبيعي", "Normal position")
          : tr("Linguo-version inf.", "ميلان لساني سفلي", "Lower retroclination")
      ),
    },
    {
      name: "IMPA",
      subtitle: tr(
        "Incisive inf. / Plan mandibulaire (Tweed)",
        "القاطعة السفلية / مستوى الفك السفلي",
        "Lower incisor / Mandibular plane (Tweed)"
      ),
      required: ["Go", "Me", "Ii", "Ai"],
      norm: "90° ± 5°",
      result: makeRes("IMPA", impaRaw, "90° ± 5°", (v) =>
        v < 85
          ? tr("Linguo-version inf.", "ميلان لساني سفلي", "Lower retroclination")
          : v <= 95
          ? tr("Normo-positionnée", "موضع طبيعي", "Normal position")
          : tr("Vestibulo-version inf.", "ميلان شفوي سفلي", "Lower proclination")
      ),
    },
    {
      name: "I / NA",
      subtitle: tr(
        "Inclinaison incisive sup. / NA",
        "ميلان القاطعة العلوية / NA",
        "Upper incisor inclination / NA"
      ),
      required: ["N", "A", "Is", "As"],
      norm: "22° ± 4°",
      result: makeRes("I / NA", iNaRaw, "22° ± 4°", (v) =>
        v < 18
          ? tr("Linguo-version sup.", "ميلان حنكي علوي", "Upper retroclination")
          : v <= 26
          ? tr("Inclinaison normale", "ميلان طبيعي", "Normal inclination")
          : tr("Vestibulo-version sup.", "ميلان شفوي علوي", "Upper proclination")
      ),
    },
    {
      name: "i / NB",
      subtitle: tr(
        "Inclinaison incisive inf. / NB",
        "ميلان القاطعة السفلية / NB",
        "Lower incisor inclination / NB"
      ),
      required: ["N", "B", "Ii", "Ai"],
      norm: "25° ± 4°",
      result: makeRes("i / NB", iNbRaw, "25° ± 4°", (v) =>
        v < 21
          ? tr("Linguo-version inf.", "ميلان لساني سفلي", "Lower retroclination")
          : v <= 29
          ? tr("Inclinaison normale", "ميلان طبيعي", "Normal inclination")
          : tr("Vestibulo-version inf.", "ميلان شفوي سفلي", "Lower proclination")
      ),
    },
    {
      name: "I / i",
      subtitle: tr(
        "Angle inter-incisif",
        "الزاوية بين القواطع",
        "Inter-incisal angle"
      ),
      required: ["Is", "As", "Ii", "Ai"],
      norm: "131° ± 5°",
      result: makeRes("I / i", interIncRaw, "131° ± 5°", (v) =>
        v < 126
          ? tr("Biproalvéolie", "تقدم سنخي ثنائي", "Bimaxillary proclination")
          : v <= 136
          ? tr("Angle normal", "زاوية طبيعية", "Normal angle")
          : tr("Birétroalvéolie", "تراجع سنخي ثنائي", "Bimaxillary retroclination")
      ),
    },
    {
      name: "I / F",
      subtitle: tr(
        "Incisive sup. / Francfort",
        "القاطعة العلوية / فرانكفورت",
        "Upper incisor / Frankfort"
      ),
      required: ["Po", "Or", "Is", "As"],
      norm: "107° ± 3°",
      result: makeRes("I / F", iFrancfortRaw, "107° ± 3°", (v) =>
        v < 104
          ? tr("Palato-version sup.", "ميلان حنكي علوي", "Upper retroclination")
          : v <= 110
          ? tr("Inclinaison normale", "ميلان طبيعي", "Normal inclination")
          : tr("Vestibulo-version sup.", "ميلان شفوي علوي", "Upper proclination")
      ),
    },
  ];

  const results = rows
    .map((r) => r.result)
    .filter((r): r is ODFAnalysisResult => Boolean(r));

  return { rows, results, classification, verticalType };
}

function getInterpretationTone(interpretation: string): {
  badge: string;
  box: string;
  dot: string;
} {
  const lower = interpretation.toLowerCase();
  if (
    lower.includes("classe ii") ||
    lower.includes("classe iii") ||
    lower.includes("class ii") ||
    lower.includes("class iii") ||
    lower.includes("الصنف ii") ||
    lower.includes("الصنف iii")
  ) {
    return {
      badge: "bg-rose-50 text-rose-800 border-rose-200",
      box: "bg-rose-50/75 border-rose-200 text-rose-950",
      dot: "bg-rose-500",
    };
  }
  if (
    lower.includes("normal") ||
    lower.includes("normognath") ||
    lower.includes("normodivergent") ||
    lower.includes("normo-position") ||
    lower.includes("classe i ") ||
    lower === "classe i squelettique" ||
    lower.includes("class i") ||
    lower.includes("الصنف i") ||
    lower.includes("طبيعي") ||
    lower.includes("عادي")
  ) {
    return {
      badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
      box: "bg-emerald-50/75 border-emerald-200 text-emerald-950",
      dot: "bg-emerald-500",
    };
  }
  return {
    badge: "bg-amber-50 text-amber-900 border-amber-200",
    box: "bg-amber-50/75 border-amber-200 text-amber-950",
    dot: "bg-amber-500",
  };
}

async function compressCephImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1800;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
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
      resolve(canvas.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

export interface OdfCephalometrieSectionProps {
  patient?: Patient;
  value?: ODFCephalometry;
  onChange: (next: ODFCephalometry) => void;
  storage?: {
    getPatientPhotos?: (patientId: string) => PatientPhoto[];
    savePhoto?: (photo: PatientPhoto) => Promise<any> | void;
  };
  lang?: string;
  isAnalyseOpen?: boolean;
  onAnalyseOpenChange?: (open: boolean) => void;
}

export const OdfCephalometrieSection: React.FC<OdfCephalometrieSectionProps> = ({
  patient,
  value,
  onChange,
  storage,
  lang = "fr",
  isAnalyseOpen: controlledIsAnalyseOpen,
  onAnalyseOpenChange,
}) => {
  const odfTheme = useOdfTheme();
  const l: "fr" | "ar" | "en" =
    lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const cephData: ODFCephalometry = value || DEFAULT_ODF_CEPHALOMETRY;
  const patientId = patient?.id ? String(patient.id) : "";

  const [imageAspect, setImageAspect] = useState<number>(
    cephData.imageAspect && cephData.imageAspect > 0.2
      ? cephData.imageAspect
      : 4 / 3
  );
  const [activeLandmarkId, setActiveLandmarkId] = useState<string | null>(() => {
    const placedIds = new Set((value?.landmarks || []).map((l) => l.id));
    return CEPH_LANDMARKS.find((d) => !placedIds.has(d.id))?.id ?? null;
  });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoverLandmarkId, setHoverLandmarkId] = useState<string | null>(null);
  const [showTracings, setShowTracings] = useState(true);
  const [negativeMode, setNegativeMode] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [isUploading, setIsUploading] = useState(false);
  const [patientXrays, setPatientXrays] = useState<PatientPhoto[]>([]);
  const [showRadioPicker, setShowRadioPicker] = useState(false);
  const [placementOrder, setPlacementOrder] = useState<string[]>([]);
  const [internalIsAnalyseOpen, setInternalIsAnalyseOpen] = useState(false);
  const [showMeasuresDetail, setShowMeasuresDetail] = useState(false);

  const isAnalyseOpen =
    controlledIsAnalyseOpen !== undefined
      ? controlledIsAnalyseOpen
      : internalIsAnalyseOpen;

  const setIsAnalyseOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved =
        typeof next === "function" ? next(isAnalyseOpen) : next;
      if (controlledIsAnalyseOpen === undefined) {
        setInternalIsAnalyseOpen(resolved);
      }
      onAnalyseOpenChange?.(resolved);
    },
    [controlledIsAnalyseOpen, isAnalyseOpen, onAnalyseOpenChange]
  );

  const analyseSectionRef = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const latestDataRef = useRef<ODFCephalometry>(cephData);
  latestDataRef.current = cephData;

  useEffect(() => {
    if (!isAnalyseOpen) return;
    let frame1 = 0;
    let frame2 = 0;
    frame1 = requestAnimationFrame(() => {
      frame2 = requestAnimationFrame(() => {
        analyseSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
    return () => {
      cancelAnimationFrame(frame1);
      cancelAnimationFrame(frame2);
    };
  }, [isAnalyseOpen]);

  useEffect(() => {
    if (value?.imageAspect && value.imageAspect > 0.2) {
      setImageAspect(value.imageAspect);
    }
  }, [value?.imageAspect]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const multiplier =
        e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? el.clientHeight : 1;
      const dx = e.deltaX * multiplier;
      const dy = e.deltaY * multiplier;

      if (e.shiftKey && dx === 0) {
        el.scrollLeft += dy;
      } else {
        el.scrollTop += dy;
        el.scrollLeft += dx;
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [cephData.photoUrl]);

  useEffect(() => {
    if (!patientId) {
      setPatientXrays([]);
      return;
    }
    let mounted = true;
    const fromStorage = storage?.getPatientPhotos
      ? storage.getPatientPhotos(patientId).filter((p) => p.type === "xray")
      : [];
    setPatientXrays(fromStorage);

    if (String(patientId).startsWith("sim-")) {
      return () => {
        mounted = false;
      };
    }

    fetch(`/api/photos?patientId=${encodeURIComponent(patientId)}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => {
        if (!mounted || !Array.isArray(list)) return;
        const latestStorage = storage?.getPatientPhotos
          ? storage.getPatientPhotos(patientId).filter((p) => p.type === "xray")
          : [];
        const seen = new Set<string>();
        const xrays = [...list, ...latestStorage].filter((p: PatientPhoto) => {
          if (!p || !p.id || p.type !== "xray" || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
        setPatientXrays(xrays);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, [patientId, storage]);

  const placedMap = useMemo(() => {
    const map: Record<string, ODFLandmark> = {};
    (cephData.landmarks || []).forEach((lm) => {
      map[lm.id] = lm;
    });
    return map;
  }, [cephData.landmarks]);

  useEffect(() => {
    const firstMissing = CEPH_LANDMARKS.find((d) => !placedMap[d.id]);
    if (!firstMissing) {
      setActiveLandmarkId(null);
    } else if (!activeLandmarkId || placedMap[activeLandmarkId]) {
      setActiveLandmarkId(firstMissing.id);
    }
  }, [cephData.photoUrl]);

  const analysis = useMemo(
    () => computeCephalometricAnalysis(cephData.landmarks || [], imageAspect, l),
    [cephData.landmarks, imageAspect, l]
  );

  const commitCephUpdate = (
    nextLandmarks: ODFLandmark[],
    nextAspect = imageAspect,
    extraPatch?: Partial<ODFCephalometry>
  ) => {
    const computed = computeCephalometricAnalysis(nextLandmarks, nextAspect, l);
    onChange({
      ...latestDataRef.current,
      ...extraPatch,
      imageAspect: nextAspect,
      landmarks: nextLandmarks,
      results: computed.results,
      classification: computed.classification,
    });
  };

  const handleUploadCeph = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    try {
      const raw = await readFileAsDataUrl(files[0]);
      if (!raw) return;
      const compressed = await compressCephImage(raw);

      if (patientId) {
        const newPhoto: PatientPhoto = {
          id: `ceph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          patientId,
          type: "xray",
          tag: "ODF - Téléradiographie (Céphalo)",
          date: new Date().toISOString(),
          url: compressed,
        };
        if (storage?.savePhoto) {
          try {
            await storage.savePhoto(newPhoto);
          } catch {}
        }
        try {
          await fetch("/api/photos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify([newPhoto]),
          });
        } catch {}
        setPatientXrays((prev) => [newPhoto, ...prev]);
      }

      commitCephUpdate([], imageAspect, {
        photoUrl: compressed,
        classification: undefined,
      });
      setPlacementOrder([]);
      setActiveLandmarkId("S");
      setShowRadioPicker(false);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const getRelativePercentCoords = (
    clientX: number,
    clientY: number
  ): { x: number; y: number } | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: clamp(((clientX - rect.left) / rect.width) * 100, 0, 100),
      y: clamp(((clientY - rect.top) / rect.height) * 100, 0, 100),
    };
  };

  const upsertLandmark = (id: string, x: number, y: number) => {
    const def = CEPH_LANDMARKS.find((d) => d.id === id);
    const current = latestDataRef.current.landmarks || [];
    const exists = current.some((l) => l.id === id);
    const nextLandmarks = exists
      ? current.map((l) => (l.id === id ? { ...l, x, y } : l))
      : [...current, { id, name: def?.label || id, x, y }];

    commitCephUpdate(nextLandmarks);
    return nextLandmarks;
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (draggingId || !activeLandmarkId) return;
    const coords = getRelativePercentCoords(e.clientX, e.clientY);
    if (!coords) return;

    const targetId = activeLandmarkId;
    const nextLandmarks = upsertLandmark(targetId, coords.x, coords.y);
    setPlacementOrder((prev) => [...prev.filter((id) => id !== targetId), targetId]);

    const nextIds = new Set(nextLandmarks.map((l) => l.id));
    const currentIdx = CEPH_LANDMARKS.findIndex((d) => d.id === targetId);
    const afterCurrent = CEPH_LANDMARKS.slice(currentIdx + 1).find(
      (d) => !nextIds.has(d.id)
    );
    const anyMissing =
      afterCurrent || CEPH_LANDMARKS.find((d) => !nextIds.has(d.id));
    setActiveLandmarkId(anyMissing ? anyMissing.id : null);
  };

  const handlePointPointerDown = (
    e: React.PointerEvent<SVGGElement>,
    landmarkId: string
  ) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(landmarkId);
    setActiveLandmarkId(landmarkId);
  };

  const handlePointPointerMove = (
    e: React.PointerEvent<SVGGElement>,
    landmarkId: string
  ) => {
    if (draggingId !== landmarkId) return;
    e.stopPropagation();
    const coords = getRelativePercentCoords(e.clientX, e.clientY);
    if (!coords) return;
    upsertLandmark(landmarkId, coords.x, coords.y);
  };

  const handlePointPointerUp = (
    e: React.PointerEvent<SVGGElement>,
    landmarkId: string
  ) => {
    if (draggingId !== landmarkId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const currentIds = new Set(
      (latestDataRef.current.landmarks || []).map((l) => l.id)
    );
    const missing = CEPH_LANDMARKS.find((d) => !currentIds.has(d.id));
    if (!missing) {
      setActiveLandmarkId(null);
    }
    setTimeout(() => setDraggingId(null), 0);
  };

  const handleRemoveLandmark = (id: string) => {
    const next = (cephData.landmarks || []).filter((l) => l.id !== id);
    setPlacementOrder((prev) => prev.filter((item) => item !== id));
    commitCephUpdate(next);
    setActiveLandmarkId(id);
  };

  const handleUndoLastLandmark = () => {
    const current = cephData.landmarks || [];
    if (current.length === 0) return;

    const currentIds = new Set(current.map((l) => l.id));
    const trackedLast = [...placementOrder]
      .reverse()
      .find((id) => currentIds.has(id));
    const targetId = trackedLast || current[current.length - 1].id;

    handleRemoveLandmark(targetId);
  };

  const handleRemoveImage = () => {
    onChange({
      photoUrl: "",
      landmarks: [],
      results: [],
      notes: cephData.notes || "",
    });
    setPlacementOrder([]);
    setActiveLandmarkId("S");
  };

  const svgHeight = Math.round(1000 / imageAspect);
  const toSvgCoords = (lm: ODFLandmark) => ({
    cx: (lm.x / 100) * 1000,
    cy: (lm.y / 100) * svgHeight,
  });

  const placedCount = Object.keys(placedMap).length;

  const zoomSteps = [1, 1.5, 2, 2.5, 3] as const;
  const handleZoomStep = (direction: "in" | "out") => {
    const idx = zoomSteps.indexOf(zoomLevel as any);
    const currentIndex = idx === -1 ? 0 : idx;
    const nextIndex =
      direction === "in"
        ? Math.min(zoomSteps.length - 1, currentIndex + 1)
        : Math.max(0, currentIndex - 1);
    const nextZoom = zoomSteps[nextIndex];
    if (nextZoom === zoomLevel) return;

    const vp = viewportRef.current;
    const centerRatioX =
      vp && vp.scrollWidth > 0
        ? (vp.scrollLeft + vp.clientWidth / 2) / vp.scrollWidth
        : 0.5;
    const centerRatioY =
      vp && vp.scrollHeight > 0
        ? (vp.scrollTop + vp.clientHeight / 2) / vp.scrollHeight
        : 0.5;

    setZoomLevel(nextZoom);

    if (vp) {
      requestAnimationFrame(() => {
        const el = viewportRef.current;
        if (!el) return;
        el.scrollLeft = Math.max(
          0,
          centerRatioX * el.scrollWidth - el.clientWidth / 2
        );
        el.scrollTop = Math.max(
          0,
          centerRatioY * el.scrollHeight - el.clientHeight / 2
        );
      });
    }
  };

  const activeLandmark = activeLandmarkId
    ? CEPH_LANDMARKS.find((d) => d.id === activeLandmarkId) || null
    : null;
  const allLandmarksPlaced = placedCount >= CEPH_LANDMARKS.length;

  return (
    <div className="space-y-4">
      {!isAnalyseOpen && (
        <div className={`rounded-2xl border ${odfTheme.cardBorder} bg-white shadow-md px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl ${odfTheme.softBg} ${odfTheme.accentText} border ${odfTheme.subBorder} flex items-center justify-center shrink-0`}>
              <Compass size={20} />
            </div>
            <div className="min-w-0">
              <h3 className={`text-xs sm:text-[13px] font-black uppercase tracking-wider ${odfTheme.accentText} truncate`}>
                Analyse Céphalométrique
              </h3>
              <p className="text-[11px] font-semibold text-slate-500 truncate">
                {cephData.photoUrl
                  ? `${placedCount}/${CEPH_LANDMARKS.length} points placés sur la téléradiographie`
                  : "Importer une téléradiographie et tracer les points céphalométriques"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAnalyseOpen(true)}
            className={`h-10 px-5 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0`}
          >
            <Compass size={15} className="shrink-0" />
            <span>Ouvrir l&apos;analyse</span>
          </button>
        </div>
      )}

      {isAnalyseOpen && (
        <section
          ref={analyseSectionRef}
          className={`rounded-2xl border ${odfTheme.cardBorder} shadow-md bg-white p-4 sm:p-5 space-y-4`}
        >
          <>
            {/* En-tête */}
            <div className={`-mx-4 -mt-4 sm:-mx-5 sm:-mt-5 px-4 sm:px-5 py-3 rounded-t-[15px] ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex flex-wrap items-center justify-between gap-2.5`}>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <Compass size={17} className={`${odfTheme.accentIcon} shrink-0`} />
                <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                  {l === "ar"
                    ? "8. التحليل السيفالومتري (الأشعة الجانبية للرأس)"
                    : l === "en"
                    ? "8. Cephalometric Analysis (Lateral Cephalogram)"
                    : "8. Analyse Céphalométrique"}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUploadCeph(e.target.files)}
                />

                {patientXrays.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowRadioPicker((prev) => !prev)}
                    className={`h-8 px-3 rounded-lg border text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                      showRadioPicker
                        ? "bg-white/25 border-white/60 text-white"
                        : "bg-white/10 hover:bg-white/20 border-white/25 text-white"
                    }`}
                  >
                    <FolderOpen size={13} />
                    <span>
                      {l === "ar"
                        ? `أشعة المريض (${patientXrays.length})`
                        : l === "en"
                        ? `Patient X-rays (${patientXrays.length})`
                        : `Radios du patient (${patientXrays.length})`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className={`h-8 px-3 rounded-lg bg-white ${odfTheme.hoverSoftBg} disabled:opacity-50 ${odfTheme.accentText} text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-2xs`}
                >
                  <Upload size={13} />
                  <span>
                    {isUploading
                      ? l === "ar"
                        ? "جارٍ الاستيراد..."
                        : l === "en"
                        ? "Importing..."
                        : "Import..."
                      : cephData.photoUrl
                      ? l === "ar"
                        ? "تغيير الصورة"
                        : l === "en"
                        ? "Change ceph"
                        : "Changer céphalo"
                      : l === "ar"
                      ? "استيراد صورة"
                      : l === "en"
                      ? "Import ceph"
                      : "Importer céphalo"}
                  </span>
                </button>

                {cephData.photoUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="h-8 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-600 border border-rose-300/40 text-rose-100 hover:text-white text-[11px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer"
                    title={
                      l === "ar"
                        ? "إزالة الصورة السيفالومترية"
                        : l === "en"
                        ? "Remove cephalometric image"
                        : "Retirer l'image céphalométrique"
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsAnalyseOpen(false)}
                  title={
                    l === "ar"
                      ? "طي القسم"
                      : l === "en"
                      ? "Collapse section"
                      : "Réduire la section"
                  }
                  className={`h-8 px-2.5 rounded-full bg-white ${odfTheme.accentText} ${odfTheme.hoverSoftBg} text-[11px] font-black uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-2xs`}
                >
                  <span>
                    {l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
                  </span>
                  <ChevronUp size={13} />
                </button>
              </div>
            </div>

      {/* Sélecteur rapide depuis les radiographies existantes du patient */}
      {showRadioPicker && patientXrays.length > 0 && (
        <div className={`p-3 rounded-xl bg-slate-50 border ${odfTheme.subBorder} space-y-2`}>
          <div className={`text-[11px] font-black uppercase tracking-wider ${odfTheme.accentText}`}>
            {l === "ar"
              ? "اختر صورة أشعة مسجلة لهذا المريض :"
              : l === "en"
              ? "Select a saved radiograph for this patient:"
              : "Sélectionner une radiographie enregistrée pour ce patient :"}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            {patientXrays.map((rx) => {
              const isCurrent = cephData.photoUrl === rx.url;
              return (
                <button
                  key={rx.id}
                  type="button"
                  onClick={() => {
                    commitCephUpdate([], imageAspect, {
                      photoUrl: rx.url,
                      classification: undefined,
                    });
                    setPlacementOrder([]);
                    setActiveLandmarkId("S");
                    setShowRadioPicker(false);
                  }}
                  className={`group relative rounded-xl overflow-hidden border-2 aspect-[4/3] bg-slate-950 cursor-pointer transition-all ${
                    isCurrent
                      ? `${odfTheme.cardBorder} ${odfTheme.ringActive}`
                      : `border-slate-200 ${odfTheme.hoverCardBorder}`
                  }`}
                >
                  <img
                    src={rx.url}
                    alt={rx.tag || (l === "ar" ? "أشعة" : l === "en" ? "Radiograph" : "Radiographie")}
                    className="w-full h-full object-cover"
                  />
                  <div className={`absolute inset-x-0 bottom-0 bg-black/75 px-1.5 py-1 text-[9px] font-bold text-white truncate ${isRtl ? "text-right" : "text-left"}`}>
                    {(rx.tag || (l === "ar" ? "أشعة" : l === "en" ? "X-ray" : "Radio")).replace(/^ODF\s*-\s*/i, "")}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Corps principal : Image céphalométrique à gauche + Outils d'affichage à droite */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Colonne gauche : Visionneuse interactive */}
        <div dir="ltr" className="xl:col-span-10 min-w-0 flex flex-col">
          {cephData.photoUrl ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shadow-inner flex-1 flex flex-col">
              <div
                ref={viewportRef}
                className="max-h-[600px] overflow-auto overscroll-contain bg-black p-1 flex-1 table-scroll-container"
              >
                <div
                  className="relative select-none mx-auto"
                  style={{ width: `${zoomLevel * 100}%` }}
                >
                  <img
                    src={cephData.photoUrl}
                    alt="Téléradiographie céphalométrique de profil"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                        const nextAspect = img.naturalWidth / img.naturalHeight;
                        if (Math.abs(nextAspect - imageAspect) > 0.01) {
                          setImageAspect(nextAspect);
                          commitCephUpdate(cephData.landmarks || [], nextAspect);
                        }
                      }
                    }}
                    className={`block w-full h-auto select-none pointer-events-none ${
                      negativeMode ? "invert" : ""
                    } ${highContrast ? "contrast-125 brightness-110" : ""}`}
                  />

                  <svg
                    ref={svgRef}
                    viewBox={`0 0 1000 ${svgHeight}`}
                    onClick={handleCanvasClick}
                    className={`absolute inset-0 w-full h-full touch-none ${
                      activeLandmarkId ? "cursor-crosshair" : "cursor-default"
                    }`}
                  >
                    {/* Lignes et plans céphalométriques */}
                    {showTracings &&
                      CEPH_PLANES.map((plane) => {
                        const pFrom = placedMap[plane.from];
                        const pTo = placedMap[plane.to];
                        if (!pFrom || !pTo) return null;
                        const c1 = toSvgCoords(pFrom);
                        const c2 = toSvgCoords(pTo);
                        return (
                          <line
                            key={`${plane.from}-${plane.to}`}
                            x1={c1.cx}
                            y1={c1.cy}
                            x2={c2.cx}
                            y2={c2.cy}
                            stroke={plane.color}
                            strokeWidth={2.5}
                            strokeDasharray={plane.dashed ? "8 5" : undefined}
                            strokeOpacity={0.9}
                          />
                        );
                      })}

                    {/* Points céphalométriques cliquables et déplaçables */}
                    {CEPH_LANDMARKS.map((def) => {
                      const lm = placedMap[def.id];
                      if (!lm) return null;
                      const { cx, cy } = toSvgCoords(lm);
                      const isActive =
                        activeLandmarkId === def.id ||
                        draggingId === def.id ||
                        hoverLandmarkId === def.id;

                      return (
                        <g
                          key={def.id}
                          onPointerDown={(e) =>
                            handlePointPointerDown(e, def.id)
                          }
                          onPointerMove={(e) =>
                            handlePointPointerMove(e, def.id)
                          }
                          onPointerUp={(e) => handlePointPointerUp(e, def.id)}
                          onPointerEnter={() => setHoverLandmarkId(def.id)}
                          onPointerLeave={() => setHoverLandmarkId(null)}
                          onClick={(e) => e.stopPropagation()}
                          className="cursor-grab active:cursor-grabbing"
                        >
                          {/* Zone de saisie élargie */}
                          <circle cx={cx} cy={cy} r={16} fill="transparent" />

                          {isActive && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={11}
                              fill="none"
                              stroke="#ffffff"
                              strokeWidth={2}
                              strokeOpacity={0.9}
                            />
                          )}

                          <circle
                            cx={cx}
                            cy={cy}
                            r={isActive ? 6.5 : 5}
                            fill={def.color}
                            stroke="#020617"
                            strokeWidth={1.8}
                          />

                          <rect
                            x={cx + 8}
                            y={cy - 14}
                            width={def.code.length * 8.5 + 10}
                            height={18}
                            rx={4}
                            fill="#020617"
                            fillOpacity={0.82}
                          />
                          <text
                            x={cx + 13}
                            y={cy - 1}
                            fill={def.color}
                            fontSize={12}
                            fontWeight={800}
                            fontFamily="monospace"
                          >
                            {def.code}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>
          ) : (
            <div
              dir={isRtl ? "rtl" : "ltr"}
              className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/80 py-14 px-5 flex-1 flex flex-col items-center justify-center text-center gap-3"
            >
              <div className={`w-12 h-12 rounded-2xl ${odfTheme.softBg} ${odfTheme.accentText} flex items-center justify-center`}>
                <ScanLine size={24} />
              </div>
              <div className="space-y-1 max-w-md">
                <div className={`text-xs sm:text-sm font-black ${odfTheme.accentText}`}>
                  {l === "ar"
                    ? "لم يتم تحميل أي صورة أشعة جانبية (سيفالومترية)"
                    : l === "en"
                    ? "No lateral cephalometric radiograph loaded"
                    : "Aucune téléradiographie céphalométrique chargée"}
                </div>
                <p className="text-[11px] font-medium text-slate-500">
                  {l === "ar"
                    ? "استورد صورة سيفالومترية أو اختر صورة أشعة للمريض أعلاه لوضع النقاط المعلمية يدوياً بالماوس وحساب الزوايا تلقائياً."
                    : l === "en"
                    ? "Import a cephalometric image or choose one of the patient's radiographs above to place landmarks manually and calculate angles automatically."
                    : "Importez une image céphalométrique ou choisissez une radiographie du patient ci-dessus pour placer manuellement les repères à la souris et calculer les angles automatiquement."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`h-9 px-4 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer active:scale-95 shadow-sm`}
              >
                <Upload size={14} />
                <span>
                  {l === "ar"
                    ? "استيراد صورة سيفالو"
                    : l === "en"
                    ? "Import cephalogram"
                    : "Importer une céphalo"}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Colonne droite : Contrôles d'affichage (Tracés, Contraste +, Négatif, Zoom, Retour) */}
        <div className="xl:col-span-2 min-w-0 flex flex-col">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 flex flex-col gap-2.5 shadow-inner flex-1">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {l === "ar" ? "العرض" : l === "en" ? "Display" : "Affichage"}
              </span>
              <span className={`px-2 py-0.5 rounded-full bg-white/10 border border-white/15 ${odfTheme.accentIcon} text-[10px] font-black tabular-nums shrink-0`}>
                {placedCount}/{CEPH_LANDMARKS.length}{" "}
                {l === "ar" ? "نقاط" : l === "en" ? "pts" : "points"}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-1 gap-2">
              <button
                type="button"
                disabled={!cephData.photoUrl}
                onClick={() => setShowTracings((prev) => !prev)}
                className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  showTracings
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                }`}
              >
                {showTracings ? <Eye size={14} /> : <EyeOff size={14} />}
                <span>
                  {l === "ar" ? "الخطوط" : l === "en" ? "Tracings" : "Tracés"}
                </span>
              </button>

              <button
                type="button"
                disabled={!cephData.photoUrl}
                onClick={() => setHighContrast((prev) => !prev)}
                className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  highContrast
                    ? "bg-sky-600 text-white shadow-sm"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                }`}
              >
                <span>
                  {l === "ar"
                    ? "تباين +"
                    : l === "en"
                    ? "Contrast +"
                    : "Contraste +"}
                </span>
              </button>

              <button
                type="button"
                disabled={!cephData.photoUrl}
                onClick={() => setNegativeMode((prev) => !prev)}
                className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  negativeMode
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                }`}
              >
                <Contrast size={14} />
                <span>
                  {l === "ar" ? "نيغاتيف" : l === "en" ? "Negative" : "Négatif"}
                </span>
              </button>

              <div
                dir="ltr"
                className="h-10 px-2 rounded-xl bg-slate-800 flex items-center justify-between gap-1"
              >
                <button
                  type="button"
                  disabled={!cephData.photoUrl || zoomLevel <= zoomSteps[0]}
                  onClick={() => handleZoomStep("out")}
                  className="w-8 h-8 rounded-lg bg-slate-700/80 hover:bg-slate-600 disabled:opacity-40 text-slate-200 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed transition-colors"
                  title={
                    l === "ar"
                      ? "تصغير"
                      : l === "en"
                      ? "Zoom out"
                      : "Zoom arrière"
                  }
                >
                  <ZoomOut size={14} />
                </button>
                <span className="px-1.5 text-xs font-mono font-bold text-slate-200 tabular-nums">
                  {zoomLevel}x
                </span>
                <button
                  type="button"
                  disabled={
                    !cephData.photoUrl ||
                    zoomLevel >= zoomSteps[zoomSteps.length - 1]
                  }
                  onClick={() => handleZoomStep("in")}
                  className="w-8 h-8 rounded-lg bg-slate-700/80 hover:bg-slate-600 disabled:opacity-40 text-slate-200 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed transition-colors"
                  title={
                    l === "ar"
                      ? "تكبير"
                      : l === "en"
                      ? "Zoom in"
                      : "Zoom avant"
                  }
                >
                  <ZoomIn size={14} />
                </button>
              </div>
            </div>

            {activeLandmark ? (
              <div className="mt-1 pt-3 border-t border-slate-800 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 px-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {l === "ar"
                      ? "النقطة المطلوب وضعها"
                      : l === "en"
                      ? "Landmark to place"
                      : "Point à placer"}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                      placedMap[activeLandmark.id]
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-sky-500/20 text-sky-300 border border-sky-500/30"
                    }`}
                  >
                    {placedMap[activeLandmark.id]
                      ? l === "ar"
                        ? "موضوعة"
                        : l === "en"
                        ? "Placed"
                        : "Placé"
                      : l === "ar"
                      ? "التالي"
                      : l === "en"
                      ? "Next"
                      : "Suivant"}
                  </span>
                </div>

                {(() => {
                  const lmText = getLandmarkText(activeLandmark, l);
                  return (
                    <div className="rounded-xl bg-slate-800/90 border border-slate-700/80 p-3 space-y-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center font-mono text-sm font-black text-slate-950 shrink-0 shadow-xs"
                          style={{ backgroundColor: activeLandmark.color }}
                        >
                          {activeLandmark.code}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-black text-white leading-tight">
                            {lmText.label}
                          </div>
                          <div className="text-[10px] font-semibold text-slate-400">
                            {l === "ar"
                              ? "المعلم النشط"
                              : l === "en"
                              ? "Active landmark"
                              : "Repère actif"}
                          </div>
                        </div>
                      </div>

                      <p className="text-[11px] leading-relaxed text-slate-200 font-medium bg-slate-950/60 rounded-lg px-2.5 py-2 border border-slate-800">
                        {lmText.description}
                      </p>
                    </div>
                  );
                })()}
              </div>
            ) : allLandmarksPlaced ? (
              <div className="mt-1 pt-3 border-t border-slate-800 flex flex-col gap-2">
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/35 p-3 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                      <CheckCircle2 size={18} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-black uppercase tracking-wider text-emerald-300 leading-tight">
                        {l === "ar"
                          ? "مكتمل"
                          : l === "en"
                          ? "Complete"
                          : "Terminé"}
                      </div>
                      <div className="text-[10px] font-semibold text-emerald-200/80">
                        {l === "ar"
                          ? `تم وضع ${placedCount}/${CEPH_LANDMARKS.length} نقطة`
                          : l === "en"
                          ? `${placedCount}/${CEPH_LANDMARKS.length} landmarks placed`
                          : `${placedCount}/${CEPH_LANDMARKS.length} points placés`}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] leading-relaxed text-emerald-100/90 font-medium bg-slate-950/50 rounded-lg px-2.5 py-2 border border-emerald-500/20">
                    {l === "ar"
                      ? "تم وضع جميع النقاط. انقر على نقطة أدناه أو اسحبها على الصورة لتعديلها."
                      : l === "en"
                      ? "All landmarks have been placed. Click a point below or drag it on the X-ray to adjust."
                      : "Tous les repères ont été placés. Cliquez sur un point ci-dessous ou glissez-le sur la radio pour l'ajuster."}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="mt-auto pt-3 border-t border-slate-800">
              <button
                type="button"
                disabled={!cephData.photoUrl || placedCount === 0}
                onClick={handleUndoLastLandmark}
                className="w-full h-10 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm disabled:bg-slate-800 disabled:text-slate-500 disabled:opacity-50 disabled:cursor-not-allowed"
                title={
                  l === "ar"
                    ? "التراجع عن آخر نقطة"
                    : l === "en"
                    ? "Undo last landmark"
                    : "Annuler le dernier point placé"
                }
              >
                <Undo2 size={15} />
                <span>
                  {l === "ar" ? "تراجع" : l === "en" ? "Undo" : "Retour"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 12 points céphalométriques sur toute la largeur en une seule ligne sans cadre */}
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-1.5">
        {CEPH_LANDMARKS.map((def) => {
          const isPlaced = Boolean(placedMap[def.id]);
          const isActive = activeLandmarkId === def.id;
          const lmText = getLandmarkText(def, l);
          return (
            <div
              key={def.id}
              className={`relative min-w-0 rounded-lg border transition-all flex items-center ${
                isRtl ? "text-right" : "text-left"
              } ${
                isActive
                  ? `${odfTheme.solidBg} text-white border-transparent shadow-xs`
                  : isPlaced
                  ? "bg-emerald-50 text-emerald-950 border-emerald-300 hover:bg-emerald-100/70"
                  : `bg-white text-slate-700 border-slate-200 ${odfTheme.hoverCardBorder}`
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  setActiveLandmarkId((prev) =>
                    prev === def.id && allLandmarksPlaced ? null : def.id
                  )
                }
                title={lmText.description}
                className={`flex-1 min-w-0 px-1.5 py-1.5 cursor-pointer ${
                  isRtl ? "text-right" : "text-left"
                }`}
              >
                <div className="flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isPlaced
                        ? "bg-emerald-500"
                        : isActive
                        ? "bg-white/80"
                        : "bg-slate-300"
                    }`}
                  />
                  <span className="text-[11px] font-black font-mono leading-none">
                    {def.code}
                  </span>
                </div>
                <div
                  className={`text-[9px] font-semibold truncate mt-0.5 ${
                    isActive ? odfTheme.accentIcon : "text-slate-500"
                  }`}
                >
                  {lmText.label}
                </div>
              </button>

              {isPlaced && (
                <button
                  type="button"
                  onClick={() => handleRemoveLandmark(def.id)}
                  title={
                    l === "ar"
                      ? `حذف النقطة ${def.code}`
                      : l === "en"
                      ? `Delete point ${def.code}`
                      : `Supprimer le point ${def.code}`
                  }
                  className={`pr-1 pl-0.5 py-1 text-[10px] font-black shrink-0 cursor-pointer ${
                    isActive
                      ? `${odfTheme.accentIcon} hover:text-white`
                      : "text-emerald-700/60 hover:text-rose-600"
                  }`}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>
          </>
        </section>
      )}

      {/* Section 8 : Tableau des mesures et angles céphalométriques (synthèse visible, détails sur demande) */}
      <section className={`rounded-2xl border ${odfTheme.cardBorder} overflow-hidden bg-white shadow-md`}>
        <div className={`px-4 sm:px-5 py-3 ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} text-white flex flex-wrap items-center justify-between gap-2.5`}>
          <div className="flex items-center gap-2 min-w-0">
            <Compass size={17} className={`${odfTheme.accentIcon} shrink-0`} />
            <span className="text-xs sm:text-[13px] font-black uppercase tracking-wider truncate">
              {l === "ar"
                ? "8. القياسات والزوايا السيفالومترية"
                : l === "en"
                ? "8. Cephalometric Angles & Measurements"
                : "8. Mesures & Angles Céphalométriques"}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowMeasuresDetail((prev) => !prev)}
              className={`px-3 py-1 rounded-full bg-white ${odfTheme.hoverSoftBg} ${odfTheme.accentText} text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 shadow-2xs`}
            >
              <span>{showMeasuresDetail ? "Moins de détails" : "Plus de détails"}</span>
              {showMeasuresDetail ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>
        </div>

        {/* Synthèse diagnostique globale */}
        {(() => {
          const sna = analysis.rows.find((r) => r.name === "SNA")?.result;
          const snb = analysis.rows.find((r) => r.name === "SNB")?.result;
          const anb = analysis.rows.find((r) => r.name === "ANB")?.result;
          const fma = analysis.rows.find((r) => r.name === "FMA")?.result;
          const gome = analysis.rows.find((r) => r.name === "GoMe / SN")?.result;
          const vert = fma || gome;

          const summaryCards = [
            {
              title: "ANB",
              value: anb ? `${anb.value.toFixed(1)}°` : "—",
              diag: anb ? anb.interpretation : "Non calculé",
              computed: Boolean(anb),
            },
            {
              title: fma ? "FMA" : "GoMe/SN",
              value: vert ? `${vert.value.toFixed(1)}°` : "—",
              diag: vert ? vert.interpretation : "Non calculé",
              computed: Boolean(vert),
            },
            {
              title: "SNA",
              value: sna ? `${sna.value.toFixed(1)}°` : "—",
              diag: sna ? sna.interpretation : "Non calculé",
              computed: Boolean(sna),
            },
            {
              title: "SNB",
              value: snb ? `${snb.value.toFixed(1)}°` : "—",
              diag: snb ? snb.interpretation : "Non calculé",
              computed: Boolean(snb),
            },
          ];

          return (
            <div
              className={`px-3.5 pt-3.5 ${
                showMeasuresDetail ? "pb-1" : "pb-3.5"
              } bg-slate-50/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5`}
            >
              {summaryCards.map((card) => {
                const tone = card.computed
                  ? getInterpretationTone(card.diag)
                  : null;
                return (
                  <div
                    key={card.title}
                    className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2.5 ${
                      tone
                        ? tone.box
                        : "bg-white border-slate-200 text-slate-400"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[15px] font-extrabold truncate">
                        {card.diag}
                      </div>
                    </div>
                    <div
                      dir="ltr"
                      className="flex flex-col items-end shrink-0 leading-tight"
                    >
                      <div className="text-lg font-mono font-black tabular-nums">
                        {card.value}
                      </div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 mt-0.5">
                        {card.title}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {showMeasuresDetail && (
        <div className="p-3.5 grid grid-cols-1 lg:grid-cols-2 gap-3.5 bg-slate-50/70">
          {[
            {
              title:
                l === "ar"
                  ? "العلاقات الهيكلية والتباعد"
                  : l === "en"
                  ? "Skeletal Relationships & Divergence"
                  : "Rapports squelettiques & divergence",
              headerBgClass: "bg-[#bfd9ff]",
              items: analysis.rows.slice(0, 5),
            },
            {
              title:
                l === "ar"
                  ? "اتجاه الأسنان والقواطع"
                  : l === "en"
                  ? "Dental & Incisor Orientation"
                  : "Orientation dentaire & incisives",
              headerBgClass: "bg-[#e2f186]",
              items: analysis.rows.slice(5),
            },
          ].map((group) => {
            const computedCount = group.items.filter((r) => Boolean(r.result)).length;
            return (
              <div
                key={group.title}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col shadow-2xs"
              >
                <div className={`px-3.5 py-2 ${group.headerBgClass} border-b border-slate-200 flex items-center justify-between gap-2`}>
                  <span className={`text-[10.5px] font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                    {group.title}
                  </span>
                  <span className="text-[10.5px] font-bold text-slate-500 tabular-nums">
                    {computedCount}/{group.items.length}
                  </span>
                </div>

                <div className="divide-y divide-slate-100 flex-1">
                  {group.items.map((row) => {
                    const missing = row.required.filter((id) => !placedMap[id]);
                    const tone = row.result
                      ? getInterpretationTone(row.result.interpretation)
                      : null;
                    return (
                      <div
                        key={row.name}
                        className={`px-3.5 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 even:bg-slate-50/40 ${odfTheme.hoverSoftBg} transition-colors`}
                      >
                        {/* Nom de l'angle et description */}
                        <div className="flex-1 min-w-[140px]">
                          <div className={`font-black ${odfTheme.accentText} text-sm leading-tight`}>
                            {row.name}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5">
                            {row.subtitle}
                          </div>
                        </div>

                        {/* Grande case Mesure + Norme */}
                        <div
                          dir="ltr"
                          className={`min-w-[118px] shrink-0 rounded-xl border px-3 py-1.5 text-center ${
                            tone
                              ? tone.box
                              : "bg-slate-50 border-slate-200 text-slate-400"
                          }`}
                        >
                          <div className="text-lg sm:text-xl font-mono font-black tabular-nums leading-none">
                            {row.result ? `${row.result.value.toFixed(1)}°` : "—"}
                          </div>
                          <div className="text-[10px] font-mono font-semibold text-slate-500 mt-1 whitespace-nowrap">
                            {l === "ar"
                              ? "المعيار :"
                              : l === "en"
                              ? "Norm:"
                              : "Norme :"}{" "}
                            {row.norm}
                          </div>
                        </div>

                        {/* Diagnostic / Points manquants */}
                        <div className="w-full sm:w-[185px] shrink-0 flex sm:justify-end">
                          {row.result && tone ? (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-extrabold whitespace-nowrap ${tone.badge}`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${tone.dot}`}
                              />
                              <span>{row.result.interpretation}</span>
                            </span>
                          ) : (
                            <div className="flex flex-wrap sm:justify-end gap-1">
                              {missing.map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    setActiveLandmarkId(m);
                                    setIsAnalyseOpen(true);
                                    requestAnimationFrame(() => {
                                      analyseSectionRef.current?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "nearest",
                                      });
                                    });
                                  }}
                                  title={
                                    l === "ar"
                                      ? `وضع النقطة ${m}`
                                      : l === "en"
                                      ? `Place point ${m}`
                                      : `Placer le point ${m}`
                                  }
                                  className={`px-2 py-1 rounded-lg bg-slate-100 ${odfTheme.hoverSoftBg} text-slate-600 font-mono text-[10px] font-bold cursor-pointer transition-colors`}
                                >
                                  +{m}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
        )}

        <div className="md:hidden px-3.5 pb-3.5 pt-0.5 bg-slate-50/70 flex justify-center">
          <button
            type="button"
            onClick={() => setShowMeasuresDetail((prev) => !prev)}
            className={`w-full py-2 px-4 rounded-xl bg-white ${odfTheme.hoverSoftBg} border border-slate-200/90 ${odfTheme.accentText} text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-2xs`}
          >
            <span>{showMeasuresDetail ? "Moins de détails" : "Plus de détails"}</span>
            {showMeasuresDetail ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </section>
    </div>
  );
};

export default OdfCephalometrieSection;
