import { DEFAULT_QUICK_PRICES } from "../constants";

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

export type SettingsTabKey = QuickBoxCategory | "Motif";
export type MotifSubGroup = "symptomes" | "demandes";

export interface ClinicalAct {
  name: string;
  category: ClinicalCategory;
  defaultPrice?: number;
  prices: number[];
  soinGroup?: SoinSubGroup;
  visiteUrgenceGroup?: VisiteUrgenceSubGroup;
  baseActName?: string;
}

export interface CustomMotifsConfig {
  symptomes: string[];
  demandes: string[];
  generalSymptomes: string[];
  generalDemandes: string[];
}

export const CUSTOM_QUICK_ACTS_STORAGE_KEY = "customQuickCategoryActs_v1";
export const CUSTOM_QUICK_MOTIFS_STORAGE_KEY = "customQuickMotifs_v1";
export const QUICK_ACTS_UPDATED_EVENT = "quick-acts-updated";

export const QUICK_BOX_CATEGORIES: QuickBoxCategory[] = [
  "Visite et urgence",
  "Soin dentaire",
  "Chirurgie",
  "Couronne",
];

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

export const DEFAULT_COURONNE_ACTS: ClinicalAct[] = [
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

export const FOUR_BOX_META: {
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

export const DEFAULT_STANDARD_MOTIFS: { symptomes: string[]; demandes: string[] } = {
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

export const DEFAULT_GENERAL_MOTIFS: { symptomes: string[]; demandes: string[] } = {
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

export function resolveExplicitClinicalCategory(
  raw?: string | null
): ClinicalCategory | null {
  const clean = (raw || "").trim();
  if (!clean) return null;
  if (clean === "Bridge") return "Prothèse";
  if (
    clean === "Urgence" ||
    clean === "Visite" ||
    clean === "Chirurgie" ||
    clean === "Soin dentaire" ||
    clean === "Couronne" ||
    clean === "Parodontologie" ||
    clean === "Prothèse" ||
    clean === "Orthodontie" ||
    clean === "Esthétique" ||
    clean === "Autre acte général"
  ) {
    return clean;
  }
  return null;
}

export function resolveModalActCategory(input: {
  isGeneralAct?: boolean;
  isProtheseSubContext?: boolean;
  isEsthetiqueSubContext?: boolean;
  isLockedSpecialty?: boolean;
  category?: string;
  customSectionCategoryOverride?: ClinicalCategory | null;
  selectedBox?: ClinicalCategory | null;
  initialTreatmentType?: string;
  selectedFirstActName?: string;
  acteRealise?: string;
  targetCategory?: string;
  allConfiguredQuickActs?: ClinicalAct[];
}): ClinicalCategory {
  if (input.isGeneralAct) return "Autre acte général";
  if (input.isProtheseSubContext) return "Prothèse";
  if (input.isEsthetiqueSubContext) return "Esthétique";

  if (input.isLockedSpecialty) {
    const lockedCat = resolveExplicitClinicalCategory(input.category);
    if (lockedCat) return lockedCat;
  }

  const overrideCat = resolveExplicitClinicalCategory(
    input.customSectionCategoryOverride
  );
  if (overrideCat) return overrideCat;

  const actName = (input.selectedFirstActName || input.acteRealise || "").trim();
  const cleanAct = actName.toLowerCase();
  const configuredMatch =
    cleanAct && Array.isArray(input.allConfiguredQuickActs)
      ? input.allConfiguredQuickActs.find(
          (a) => a.name.toLowerCase().trim() === cleanAct
        )
      : undefined;

  if (input.selectedBox === "Visite et urgence") {
    if (configuredMatch?.category === "Visite et urgence") {
      if (configuredMatch.visiteUrgenceGroup === "urgence") return "Urgence";
      if (configuredMatch.visiteUrgenceGroup === "visite") return "Visite";
    }
    const lower = cleanAct;
    if (
      lower.includes("urgence") ||
      lower.includes("abcès") ||
      lower.includes("abces") ||
      lower.includes("drainage") ||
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
    return "Visite";
  }

  const explicitSelectedBox = resolveExplicitClinicalCategory(input.selectedBox);
  if (explicitSelectedBox) {
    return explicitSelectedBox;
  }

  const explicitInitialType = resolveExplicitClinicalCategory(
    input.initialTreatmentType
  );
  if (explicitInitialType) {
    return explicitInitialType;
  }

  if (configuredMatch) {
    if (configuredMatch.category === "Visite et urgence") {
      if (configuredMatch.visiteUrgenceGroup === "urgence") return "Urgence";
      if (configuredMatch.visiteUrgenceGroup === "visite") return "Visite";
      return detectActCategory(actName, "Visite");
    }
    return configuredMatch.category;
  }

  const fallback =
    input.targetCategory === "Visite et urgence"
      ? "Visite"
      : input.targetCategory || "Soin dentaire";
  if (fallback === "Couronne") return "Couronne";
  return detectActCategory(actName, fallback);
}

export function normalizeMotifList(raw: unknown, fallback: string[]): string[] {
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

export function loadCustomQuickMotifs(fallbackConfig?: Partial<CustomMotifsConfig> | null): CustomMotifsConfig {
  const defaults: CustomMotifsConfig = {
    symptomes: [...DEFAULT_STANDARD_MOTIFS.symptomes],
    demandes: [...DEFAULT_STANDARD_MOTIFS.demandes],
    generalSymptomes: [...DEFAULT_GENERAL_MOTIFS.symptomes],
    generalDemandes: [...DEFAULT_GENERAL_MOTIFS.demandes],
  };
  try {
    const raw = localStorage.getItem(CUSTOM_QUICK_MOTIFS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : fallbackConfig;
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

export function isReconstructionActName(name: string): boolean {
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

export const AUTRE_MATERIAU_ACT_NAME = "Autre matériau d'obturation";

export function isCustomMaterialActName(name: string): boolean {
  const norm = (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (!norm) return false;
  return (
    /^autre\s+materiau\b/.test(norm) ||
    /^obturation\s*:\s*/.test(norm) ||
    /^obturation\s*\([^)]+\)/.test(norm)
  );
}

export function formatCustomMaterialActName(materialName: string): string {
  const clean = (materialName || "").trim();
  if (!clean) return AUTRE_MATERIAU_ACT_NAME;
  if (/^obturation\s*:/i.test(clean)) return clean;
  if (/^autre\s+mat[eé]riau/i.test(clean)) return clean;
  return `Obturation : ${clean}`;
}

export function extractCustomMaterialLabel(actName: string): string {
  const trimmed = (actName || "").trim();
  const colonMatch = trimmed.match(/^obturation\s*:\s*(.+)$/i);
  if (colonMatch) return colonMatch[1].trim();
  const parenMatch = trimmed.match(/^obturation\s*\((.+)\)$/i);
  if (parenMatch) return parenMatch[1].trim();
  const autreMatch = trimmed.match(
    /^autre\s+mat[eé]riau\s+d['’]obturation\s*[:\-–]?\s*(.*)$/i
  );
  if (autreMatch) return autreMatch[1].trim();
  return "";
}

export const COIFFAGE_DIRECT_ACT_NAME = "Coiffage pulpaire direct";
export const COIFFAGE_INDIRECT_ACT_NAME = "Coiffage pulpaire indirect";
export type CoiffageKind = "direct" | "indirect";

export function getCoiffageKind(name: string): CoiffageKind | null {
  const norm = (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (!norm) return null;
  if (/^coiffage\s+pulpaire\s+indirect\b/.test(norm)) return "indirect";
  if (/^coiffage\s+pulpaire\s+direct\b/.test(norm)) return "direct";
  return null;
}

export function isCoiffageActName(name: string): boolean {
  return getCoiffageKind(name) !== null;
}

export function getCoiffageCanonicalName(name: string): string | null {
  const kind = getCoiffageKind(name);
  if (kind === "direct") return COIFFAGE_DIRECT_ACT_NAME;
  if (kind === "indirect") return COIFFAGE_INDIRECT_ACT_NAME;
  return null;
}

export function formatCoiffageActName(
  kind: CoiffageKind,
  materialName: string
): string {
  const base =
    kind === "direct" ? COIFFAGE_DIRECT_ACT_NAME : COIFFAGE_INDIRECT_ACT_NAME;
  const clean = (materialName || "").trim();
  if (!clean) return base;
  const prefixRe =
    kind === "direct"
      ? /^coiffage\s+pulpaire\s+direct\s*[:\-–]\s*(.+)$/i
      : /^coiffage\s+pulpaire\s+indirect\s*[:\-–]\s*(.+)$/i;
  const match = clean.match(prefixRe);
  const extracted = match ? match[1].trim() : clean;
  if (!extracted) return base;
  return `${base} : ${extracted}`;
}

export function extractCoiffageMaterialLabel(actName: string): string {
  const trimmed = (actName || "").trim();
  if (!isCoiffageActName(trimmed)) return "";
  const colonMatch = trimmed.match(
    /^coiffage\s+pulpaire\s+(?:indirect|direct)\s*[:\-–]\s*(.+)$/i
  );
  if (colonMatch) return colonMatch[1].trim();
  const parenMatch = trimmed.match(
    /^coiffage\s+pulpaire\s+(?:indirect|direct)\s*\((.+)\)$/i
  );
  if (parenMatch) return parenMatch[1].trim();
  return "";
}

export function isEndoActName(name: string): boolean {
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

export function isCuretageProvisoireActName(name: string): boolean {
  const lower = (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  return lower.includes("curetage") && lower.includes("provisoire");
}

export function isCuretagePansementActName(name: string): boolean {
  const lower = (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  return (
    lower.includes("curetage") &&
    (lower.includes("pansement") || lower.includes("calmant"))
  );
}

export function resolveSoinGroup(act: { name: string; soinGroup?: SoinSubGroup }): SoinSubGroup {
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

export const SOIN_DEFINITIF_CANONICAL_ORDER: string[] = [
  "Coiffage pulpaire direct",
  "Coiffage pulpaire indirect",
  "Obturation composite",
  "Obturation amalgame",
  "Autre matériau d'obturation",
  "Curetage + calmant",
  "Curetage + pansement provisoire",
];

export const ENDODONTIE_CANONICAL_ORDER: string[] = [
  "Cavité d'accès",
  "Pulpotec",
  "Laisser la dent ouverte",
  "Alésage des canaux",
  "Médication canalaire",
  "Obturation canalaire",
  "Désobturation canalaire",
  "Retrait d'instrument",
  "Bypass",
];

export const RECONSTRUCTION_CANONICAL_ORDER: string[] = [
  "Reconstitution par composite complexe",
  "Reconstitution corono-radiculaire avec tenon",
  "Onlay",
  "Overlay",
];

export function resolveActIconAndLockKey(act: {
  name: string;
  baseActName?: string;
}): string {
  const base = (act.baseActName || "").trim();
  return base || (act.name || "").trim();
}

export function inferMissingBaseActNames(
  acts: ClinicalAct[],
  cat: QuickBoxCategory
): ClinicalAct[] {
  if (cat !== "Soin dentaire") return acts;

  const groupCanonicalMap: Record<SoinSubGroup, string[]> = {
    soin_definitif: SOIN_DEFINITIF_CANONICAL_ORDER,
    endodontie: ENDODONTIE_CANONICAL_ORDER,
    reconstruction_complexe: RECONSTRUCTION_CANONICAL_ORDER,
  };

  const next = acts.map((a) => ({ ...a }));
  (["soin_definitif", "endodontie", "reconstruction_complexe"] as SoinSubGroup[]).forEach(
    (group) => {
      const canonicalList = groupCanonicalMap[group];
      const groupIndices: number[] = [];
      const presentKeys = new Set<string>();
      const emptyMissingIndices: number[] = [];

      next.forEach((act, idx) => {
        if (resolveSoinGroup(act) !== group) return;
        groupIndices.push(idx);
        const keySource = resolveActIconAndLockKey(act);
        if (keySource) {
          presentKeys.add(normalizeActCompareKey(keySource));
        } else {
          emptyMissingIndices.push(idx);
        }
      });

      if (emptyMissingIndices.length === 0) return;
      const missingCanonical = canonicalList.filter(
        (canon) => !presentKeys.has(normalizeActCompareKey(canon))
      );
      if (missingCanonical.length === 0) return;

      // Pair cleared rows with missing canonical acts in order when group order aligns
      emptyMissingIndices.forEach((rowIdx, pos) => {
        const candidate = missingCanonical[pos];
        if (candidate) {
          next[rowIdx] = { ...next[rowIdx], baseActName: candidate };
        }
      });
    }
  );

  return next;
}

function normalizeActCompareKey(name: string): string {
  return (name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export const PROTECTED_NON_DELETABLE_QUICK_ACTS: string[] = [
  "Coiffage pulpaire direct",
  "Coiffage pulpaire indirect",
  "Désobturation canalaire",
  "Retrait d'instrument",
  "Bypass",
];

const PROTECTED_NON_DELETABLE_QUICK_ACT_KEYS = new Set<string>(
  PROTECTED_NON_DELETABLE_QUICK_ACTS.map((name) => normalizeActCompareKey(name))
);

export function isProtectedQuickActName(name: string): boolean {
  const key = normalizeActCompareKey(name);
  if (!key) return false;
  return PROTECTED_NON_DELETABLE_QUICK_ACT_KEYS.has(key);
}

export function migrateSoinDentaireActsOrderAndEntries(
  acts: ClinicalAct[],
  defaults: ClinicalAct[] = ALL_CLINICAL_ACTS.filter((a) => a.category === "Soin dentaire")
): { next: ClinicalAct[]; changed: boolean } {
  let changed = false;

  // Filter out removed "Pansement calmant", "Pansement", and "Calmant" inside Soin dentaire,
  // and migrate legacy "Curetage + pansement" -> "Curetage + calmant"
  const filtered: ClinicalAct[] = [];
  for (const act of acts) {
    const k = normalizeActCompareKey(act.name);
    if (
      k === "pansement calmant" ||
      k === "pansement" ||
      k === "calmant" ||
      k === "reconstitution corono-radiculaire (rcr)" ||
      k === "reconstitution corono-radiculaire" ||
      k === "rcr"
    ) {
      changed = true;
      continue;
    }
    if (k === "curetage + pansement") {
      changed = true;
      if (!filtered.some((f) => normalizeActCompareKey(f.name) === "curetage + calmant")) {
        filtered.push({ ...act, name: "Curetage + calmant", soinGroup: "soin_definitif" });
      }
      continue;
    }
    if (k === "curetage + calmant") {
      if (filtered.some((f) => normalizeActCompareKey(f.name) === "curetage + calmant")) {
        changed = true;
        continue;
      }
      if (act.soinGroup !== "soin_definitif") {
        filtered.push({ ...act, soinGroup: "soin_definitif" });
        changed = true;
        continue;
      }
      filtered.push(act);
      continue;
    }
    if (isCuretagePansementActName(act.name) && act.soinGroup !== "soin_definitif") {
      filtered.push({ ...act, soinGroup: "soin_definitif" });
      changed = true;
      continue;
    }
    if (k.includes("dent ouverte") && act.soinGroup !== "endodontie") {
      filtered.push({ ...act, soinGroup: "endodontie" });
      changed = true;
      continue;
    }
    const rawGroup = (act as { soinGroup?: string }).soinGroup;
    if (rawGroup === "acte_temporaire") {
      const resolved = resolveSoinGroup({ name: act.name });
      filtered.push({ ...act, soinGroup: resolved });
      changed = true;
      continue;
    }
    if (
      k === "reconstitution avec tenon fibre" ||
      k === "reconstitution avec tenon metallique" ||
      k === "reconstitution avec tenon metalique" ||
      k === "reconstitution corono-radiculaire avec tenon" ||
      k === "reconstitution corono radiculaire avec tenon"
    ) {
      const targetName = "Reconstitution corono-radiculaire avec tenon";
      if (act.name !== targetName || act.soinGroup !== "reconstruction_complexe") {
        changed = true;
      }
      if (
        !filtered.some(
          (f) =>
            normalizeActCompareKey(f.name) ===
            normalizeActCompareKey(targetName)
        )
      ) {
        filtered.push({
          ...act,
          name: targetName,
          soinGroup: "reconstruction_complexe",
        });
      } else {
        changed = true;
      }
      continue;
    }
    if (
      k === "inlay / onlay" ||
      k === "inlay/onlay" ||
      k === "inlay - onlay" ||
      k === "inlay-onlay" ||
      k === "inlay" ||
      k === "onlay"
    ) {
      const targetName = "Onlay";
      if (act.name !== targetName || act.soinGroup !== "reconstruction_complexe") {
        changed = true;
      }
      if (!filtered.some((f) => normalizeActCompareKey(f.name) === "onlay")) {
        filtered.push({
          ...act,
          name: targetName,
          soinGroup: "reconstruction_complexe",
        });
      } else {
        changed = true;
      }
      continue;
    }
    filtered.push(act);
  }

  // Ensure all canonical Soins définitifs acts exist
  for (const defName of SOIN_DEFINITIF_CANONICAL_ORDER) {
    const defKey = normalizeActCompareKey(defName);
    if (!filtered.some((a) => normalizeActCompareKey(a.name) === defKey)) {
      const defMatch = defaults.find(
        (d) => normalizeActCompareKey(d.name) === defKey
      );
      filtered.push(
        defMatch
          ? { ...defMatch, soinGroup: "soin_definitif" }
          : {
              name: defName,
              category: "Soin dentaire",
              defaultPrice: 1500,
              prices: [1000, 1500, 2000, 2500],
              soinGroup: "soin_definitif",
            }
      );
      changed = true;
    }
  }

  // Ensure all canonical Endodontie acts exist
  for (const canonName of ENDODONTIE_CANONICAL_ORDER) {
    const canonKey = normalizeActCompareKey(canonName);
    if (!filtered.some((a) => normalizeActCompareKey(a.name) === canonKey)) {
      const defMatch = defaults.find(
        (d) => normalizeActCompareKey(d.name) === canonKey
      );
      if (defMatch) {
        filtered.push({ ...defMatch, soinGroup: "endodontie" });
        changed = true;
      }
    }
  }

  // Ensure Onlay & Overlay exist in Reconstruction complexe
  for (const reconCanonName of ["Onlay", "Overlay"]) {
    const reconKey = normalizeActCompareKey(reconCanonName);
    if (!filtered.some((a) => normalizeActCompareKey(a.name) === reconKey)) {
      const defMatch = defaults.find(
        (d) => normalizeActCompareKey(d.name) === reconKey
      );
      if (defMatch) {
        filtered.push({ ...defMatch, soinGroup: "reconstruction_complexe" });
        changed = true;
      }
    }
  }

  // Partition into groups
  const soinDefActs = filtered.filter((a) => resolveSoinGroup(a) === "soin_definitif");
  const endoActs = filtered.filter((a) => resolveSoinGroup(a) === "endodontie");
  const reconActs = filtered.filter(
    (a) => resolveSoinGroup(a) === "reconstruction_complexe"
  );

  // Order Soins définitifs strictly by SOIN_DEFINITIF_CANONICAL_ORDER, keeping extras after
  const defRank = new Map<string, number>(
    SOIN_DEFINITIF_CANONICAL_ORDER.map((name, idx) => [normalizeActCompareKey(name), idx])
  );
  const orderedDef = [...soinDefActs].sort((a, b) => {
    const ra = defRank.get(normalizeActCompareKey(a.name));
    const rb = defRank.get(normalizeActCompareKey(b.name));
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return 0;
  });

  // Order Endodontie acts strictly by ENDODONTIE_CANONICAL_ORDER, keeping extras after
  const canonicalRank = new Map<string, number>(
    ENDODONTIE_CANONICAL_ORDER.map((name, idx) => [normalizeActCompareKey(name), idx])
  );
  const orderedEndo = [...endoActs].sort((a, b) => {
    const ra = canonicalRank.get(normalizeActCompareKey(a.name));
    const rb = canonicalRank.get(normalizeActCompareKey(b.name));
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return 0;
  });

  const next = [...orderedDef, ...orderedEndo, ...reconActs];
  if (!changed) {
    if (next.length !== acts.length) {
      changed = true;
    } else {
      for (let i = 0; i < next.length; i++) {
        if (
          normalizeActCompareKey(next[i].name) !==
            normalizeActCompareKey(acts[i].name) ||
          resolveSoinGroup(next[i]) !== resolveSoinGroup(acts[i])
        ) {
          changed = true;
          break;
        }
      }
    }
  }
  return { next, changed };
}

export function resolveVisiteUrgenceGroup(act: {
  name: string;
  visiteUrgenceGroup?: VisiteUrgenceSubGroup;
}): VisiteUrgenceSubGroup {
  if (act.visiteUrgenceGroup === "visite" || act.visiteUrgenceGroup === "urgence") {
    return act.visiteUrgenceGroup;
  }
  return detectActCategory(act.name, "Visite") === "Visite" ? "visite" : "urgence";
}

export function readStoredQuickPrices(): number[] {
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
}

export function readStoredSubOptionsMap(): Record<string, { label: string; prices: number[] }[]> {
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
}

export function buildDefaultQuickActsForCategory(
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
    const migratedKey = normalizeActCompareKey(migratedLabel);
    if (
      migratedKey === "pansement calmant" ||
      (cat === "Soin dentaire" &&
        (migratedKey === "pansement" ||
          migratedKey === "calmant" ||
          migratedKey === "reconstitution corono-radiculaire (rcr)" ||
          migratedKey === "reconstitution corono-radiculaire" ||
          migratedKey === "rcr"))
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

export function normalizeStoredActsArray(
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

export function loadCustomQuickCategoryActs(
  storedSubOptionsMap: Record<string, { label: string; prices: number[] }[]>,
  storedQuickPrices: number[],
  fallbackMap?: Partial<Record<QuickBoxCategory, any[]>> | null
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
    const parsed = raw ? JSON.parse(raw) : fallbackMap;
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
        (a) =>
          a.name.toLowerCase().trim() ===
          "soulagement douleur aiguë / prescription"
      )
    ) {
      const seenNames = new Set(
        result["Visite et urgence"].map((a) => a.name.toLowerCase().trim())
      );
      const migrated: ClinicalAct[] = [];
      for (const act of result["Visite et urgence"]) {
        if (
          act.name.toLowerCase().trim() ===
          "soulagement douleur aiguë / prescription"
        ) {
          if (!seenNames.has("ordonnance")) {
            migrated.push({
              ...act,
              name: "Ordonnance",
              category: "Urgence",
              visiteUrgenceGroup: "urgence",
            });
            seenNames.add("ordonnance");
          }
        } else {
          migrated.push(act);
        }
      }
      result["Visite et urgence"] = migrated;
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
        const targetTenonName = "Reconstitution corono-radiculaire avec tenon";
        const targetTenonKey = normalizeActCompareKey(targetTenonName);
        const migratedSoin: ClinicalAct[] = [];
        let changedTenon = false;
        let insertedTenon = false;
        for (const a of result["Soin dentaire"]) {
          const k = normalizeActCompareKey(a.name);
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
            (d) => normalizeActCompareKey(d.name) === targetTenonKey
          );
          if (seedTenon) {
            const compIdx = migratedSoin.findIndex((a) =>
              normalizeActCompareKey(a.name).includes("composite complexe")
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
        const filtered = result["Soin dentaire"].filter((a) => {
          const k = normalizeActCompareKey(a.name);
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
        const targetKey = normalizeActCompareKey(AUTRE_MATERIAU_ACT_NAME);
        const alreadyHas = result["Soin dentaire"].some(
          (a) => normalizeActCompareKey(a.name) === targetKey
        );
        let addedAutre = false;
        if (!alreadyHas) {
          const seedAct = defaults["Soin dentaire"].find(
            (d) => normalizeActCompareKey(d.name) === targetKey
          );
          if (seedAct) {
            const amalgamIdx = result["Soin dentaire"].findIndex(
              (a) => normalizeActCompareKey(a.name) === "obturation amalgame"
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
      if (localStorage.getItem("customQuickCategoryActs_onlay_only_v1") !== "1") {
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
          localStorage.setItem("customQuickCategoryActs_onlay_only_v1", "1");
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

export function parseActPriceInputs(
  inputs: string[],
  fallbackPrices: number[] = DEFAULT_QUICK_PRICES
): number[] {
  const tokens = inputs
    .map((t) => Number(String(t).replace(/\s+/g, "").trim()))
    .filter((n) => !isNaN(n) && n >= 0);
  const unique = Array.from(new Set(tokens));
  return unique.length > 0 ? unique : fallbackPrices.slice(0, 5);
}

export function saveCustomQuickCategoryActs(
  nextMap: Record<QuickBoxCategory, ClinicalAct[]>
): void {
  try {
    localStorage.setItem(CUSTOM_QUICK_ACTS_STORAGE_KEY, JSON.stringify(nextMap));
    window.dispatchEvent(new Event(QUICK_ACTS_UPDATED_EVENT));
  } catch (_) {}
}

export function saveCustomQuickMotifs(nextMotifs: CustomMotifsConfig): void {
  try {
    localStorage.setItem(CUSTOM_QUICK_MOTIFS_STORAGE_KEY, JSON.stringify(nextMotifs));
    window.dispatchEvent(new Event(QUICK_ACTS_UPDATED_EVENT));
  } catch (_) {}
}
