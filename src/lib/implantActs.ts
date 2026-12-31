import { isImplantContext, type ImplantContextInput } from "./implantOdontogramHelper";

export interface ImplantActItem {
  name: string;
  category: "Prothèse";
  defaultPrice: number;
  prices: number[];
}

export const IMPLANT_CHIRURGIE_ACTS: ImplantActItem[] = [
  {
    name: "Pose d'implant dentaire",
    category: "Prothèse",
    defaultPrice: 80000,
    prices: [60000, 70000, 80000, 90000, 100000],
  },
  {
    name: "Vis de cicatrisation (Implant)",
    category: "Prothèse",
    defaultPrice: 5000,
    prices: [0, 3000, 5000, 8000],
  },
  {
    name: "Contrôle ostéo-intégration implant",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 1000, 2000, 3000],
  },
  {
    name: "Greffe osseuse pré-implantaire",
    category: "Prothèse",
    defaultPrice: 25000,
    prices: [15000, 20000, 25000, 35000],
  },
  {
    name: "Sinus lift (Implant)",
    category: "Prothèse",
    defaultPrice: 35000,
    prices: [25000, 35000, 45000, 60000],
  },
  {
    name: "Guide chirurgical (Implant)",
    category: "Prothèse",
    defaultPrice: 10000,
    prices: [5000, 10000, 15000],
  },
  {
    name: "Dépose d'implant",
    category: "Prothèse",
    defaultPrice: 10000,
    prices: [5000, 10000, 15000],
  },
];

export const IMPLANT_COURONNE_ACTS: ImplantActItem[] = [
  {
    name: "Empreinte sur implant",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 3000, 5000, 8000],
  },
  {
    name: "Pilier implantaire (Abutment)",
    category: "Prothèse",
    defaultPrice: 10000,
    prices: [0, 8000, 10000, 15000],
  },
  {
    name: "Couronne provisoire sur implant",
    category: "Prothèse",
    defaultPrice: 8000,
    prices: [5000, 8000, 10000, 12000],
  },
  {
    name: "Couronne céramo-métallique sur implant",
    category: "Prothèse",
    defaultPrice: 30000,
    prices: [25000, 30000, 35000, 40000],
  },
  {
    name: "Couronne zircone sur implant",
    category: "Prothèse",
    defaultPrice: 40000,
    prices: [35000, 40000, 45000, 50000],
  },
  {
    name: "Couronne E-max sur implant",
    category: "Prothèse",
    defaultPrice: 45000,
    prices: [35000, 40000, 45000, 50000],
  },
  {
    name: "Prothèse fixée sur implants",
    category: "Prothèse",
    defaultPrice: 120000,
    prices: [80000, 100000, 120000, 150000],
  },
  {
    name: "Rescellement / Vissage couronne sur implant",
    category: "Prothèse",
    defaultPrice: 3000,
    prices: [0, 2000, 3000, 5000],
  },
];

export const IMPLANT_ALL_ACTS: ImplantActItem[] = [
  ...IMPLANT_CHIRURGIE_ACTS,
  ...IMPLANT_COURONNE_ACTS,
];

export const IMPLANT_CHIRURGIE_ACT_NAMES = new Set(
  IMPLANT_CHIRURGIE_ACTS.map((a) => a.name.toLowerCase())
);

export const IMPLANT_COURONNE_ACT_NAMES = new Set(
  IMPLANT_COURONNE_ACTS.map((a) => a.name.toLowerCase())
);

export function resolveImplantActGroup(actName: string): "implant" | "couronne" {
  const lower = (actName || "").toLowerCase().trim();
  if (IMPLANT_COURONNE_ACT_NAMES.has(lower)) return "couronne";
  if (IMPLANT_CHIRURGIE_ACT_NAMES.has(lower)) return "implant";
  if (/couronne|pilier|abutment|empreinte|vis|rescellement/.test(lower) && !/vis de cicatrisation/.test(lower)) {
    return "couronne";
  }
  return "implant";
}

export interface ImplantModalContextInput extends ImplantContextInput {
  category?: string;
  selectedBox?: string | null;
}

export function isImplantModalContext(input: ImplantModalContextInput): boolean {
  if (input.isGeneralAct) return false;
  if ((input.specialtySubType || "").trim().toLowerCase() === "implant") {
    return true;
  }
  if (input.initialTreatment?.type === "Couronne") {
    return false;
  }
  const isProtheseScope =
    input.selectedBox === "Prothèse" ||
    input.category === "Prothèse" ||
    input.initialTreatment?.type === "Prothèse";
  if (!isProtheseScope) return false;
  return isImplantContext(input);
}

export const IMPLANT_QUICK_ACTS: string[] = [
  "Pose d'implant dentaire",
  "Vis de cicatrisation (Implant)",
  "Empreinte sur implant",
  "Pilier implantaire (Abutment)",
  "Couronne céramo-métallique sur implant",
  "Couronne zircone sur implant",
  "Couronne E-max sur implant",
];

export type ImplantActIconKind = "none" | "implant" | "crown_on_implant";

export function classifyImplantActIconKind(actName: string): ImplantActIconKind {
  const norm = (actName || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  if (!norm) return "none";

  if (/\bcouronne\b/.test(norm) && /\bimplant\b|زرع/.test(norm)) {
    return "crown_on_implant";
  }

  if (/\bimplant\b|زرع/.test(norm) && !/\bempreinte\b/.test(norm)) {
    return "implant";
  }

  return "none";
}

