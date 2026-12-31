import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Check,
  Plus,
  Trash2,
  Search,
  X,
  Pill,
  Sparkles,
  Baby,
  User,
  Minus,
  Clock,
  Calendar,
  Table as TableIcon,
  RotateCcw,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { PrescriptionRow } from "./usePrintableDocumentState";

export interface MedicationSuggestionsPanelProps {
  prescriptionRows: PrescriptionRow[];
  setPrescriptionRows: React.Dispatch<React.SetStateAction<PrescriptionRow[]>>;
  allMeds?: { id: string; name: string }[];
}

export interface MedicationItem {
  id: string;
  name: string;
  dosage: string;
  duration: string;
  category: "all" | "antibiotic" | "analgesic" | "mouthwash" | "corticoid" | "other";
  defaultQuantity?: string;
  defaultDose?: string;
  defaultMoments?: string[];
  defaultMealRelation?: string;
  defaultFrequency?: string;
}

export interface StructuredPosology {
  quantity: string;
  posology: string;
  dose?: string;
  moments?: string[];
  mealRelation?: string;
  frequency?: string;
  duration: string;
}

export const DEFAULT_DENTAL_MEDS: MedicationItem[] = [
  // Antibiotiques
  { id: "m1", name: "Amoxicilline 1g", dosage: "1 gélule 2 fois/jour", duration: "7 jours", category: "antibiotic", defaultQuantity: "1 boîte", defaultDose: "1 gélule", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Après repas", defaultFrequency: "2 fois/jour" },
  { id: "m2", name: "Augmentin 1g", dosage: "1 sachet 2 fois/jour", duration: "7 jours", category: "antibiotic", defaultQuantity: "1 boîte", defaultDose: "1 sachet", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "2 fois/jour" },
  { id: "m3", name: "Clamoxyl 1g", dosage: "1 gélule 2 fois/jour", duration: "7 jours", category: "antibiotic", defaultQuantity: "1 boîte", defaultDose: "1 gélule", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Après repas", defaultFrequency: "2 fois/jour" },
  { id: "m4", name: "Flagyl 500mg", dosage: "1 comprimé 3 fois/jour", duration: "7 jours", category: "antibiotic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "3 fois/jour" },
  { id: "m5", name: "Rodogyl", dosage: "2 comprimés 2 fois/jour", duration: "6 jours", category: "antibiotic", defaultQuantity: "1 boîte", defaultDose: "2 comprimés", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "2 fois/jour" },
  { id: "m6", name: "Dalacine 300mg", dosage: "1 gélule 3 fois/jour", duration: "7 jours", category: "antibiotic", defaultQuantity: "1 boîte", defaultDose: "1 gélule", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Après repas", defaultFrequency: "3 fois/jour" },
  { id: "m7", name: "Spiramycine 3M UI", dosage: "1 comprimé 2 fois/jour", duration: "6 jours", category: "antibiotic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Avant repas", defaultFrequency: "2 fois/jour" },
  { id: "m_ped1", name: "Amoxicilline sirop 250mg/5ml (Enfant)", dosage: "50 mg/kg/j en 3 prises", duration: "7 jours", category: "antibiotic", defaultQuantity: "1 flacon", defaultDose: "1 dose-mesure", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Après repas", defaultFrequency: "3 fois/jour" },

  // Antalgiques & Anti-inflammatoires
  { id: "m8", name: "Paracétamol 1g", dosage: "1 comprimé 3 fois/jour", duration: "5 jours", category: "analgesic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "", defaultFrequency: "3 fois/jour" },
  { id: "m9", name: "Doliprane 1000mg", dosage: "1 comprimé 3 fois/jour", duration: "5 jours", category: "analgesic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Si douleur", defaultFrequency: "3 fois/jour" },
  { id: "m10", name: "Ibuprofène 400mg", dosage: "1 comprimé 3 fois/jour", duration: "5 jours", category: "analgesic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "3 fois/jour" },
  { id: "m11", name: "Kétoprofène 100mg", dosage: "1 comprimé 2 fois/jour", duration: "5 jours", category: "analgesic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "2 fois/jour" },
  { id: "m12", name: "Bi-Profenid 150mg", dosage: "1 comprimé 2 fois/jour", duration: "5 jours", category: "analgesic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "2 fois/jour" },
  { id: "m13", name: "Ixprim (Tramadol/Paracétamol)", dosage: "1 comprimé si douleur rebelle", duration: "3 jours", category: "analgesic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Si douleur rebelle", defaultFrequency: "Max 4/jour" },
  { id: "m14", name: "Antadys 100mg", dosage: "1 comprimé 3 fois/jour", duration: "4 jours", category: "analgesic", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "3 fois/jour" },
  { id: "m_ped2", name: "Doliprane sirop 2,4% (Pédiatrique)", dosage: "1 dose-poids toutes les 6h", duration: "5 jours", category: "analgesic", defaultQuantity: "1 flacon", defaultDose: "1 dose-poids", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Toutes les 6h si fièvre", defaultFrequency: "3 à 4 fois/j" },
  { id: "m_ped3", name: "Advil pédiatrique sirop (Ibuprofène)", dosage: "1 dose-poids 3 fois/jour", duration: "3 jours", category: "analgesic", defaultQuantity: "1 flacon", defaultDose: "1 dose-poids", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Pendant repas", defaultFrequency: "3 fois/jour" },

  // Corticoïdes
  { id: "m15", name: "Solupred 20mg", dosage: "1 comprimé le matin", duration: "5 jours", category: "corticoid", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin"], defaultMealRelation: "Le matin au petit-déjeuner", defaultFrequency: "1 fois/jour" },
  { id: "m16", name: "Célestène 2mg", dosage: "1 comprimé le matin", duration: "3 jours", category: "corticoid", defaultQuantity: "1 boîte", defaultDose: "1 comprimé", defaultMoments: ["Matin"], defaultMealRelation: "Le matin au petit-déjeuner", defaultFrequency: "1 fois/jour" },

  // Bains de bouche & Soins locaux
  { id: "m17", name: "Eludril", dosage: "Bain de bouche 3 fois/jour", duration: "10 jours", category: "mouthwash", defaultQuantity: "1 flacon", defaultDose: "1 bain de bouche", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Après brossage", defaultFrequency: "3 fois/jour" },
  { id: "m18", name: "Hextril", dosage: "Bain de bouche pur 3 fois/jour", duration: "7 jours", category: "mouthwash", defaultQuantity: "1 flacon", defaultDose: "1 bain de bouche", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Après brossage", defaultFrequency: "3 fois/jour" },
  { id: "m19", name: "Paroex", dosage: "Bain de bouche 2 fois/jour", duration: "10 jours", category: "mouthwash", defaultQuantity: "1 flacon", defaultDose: "1 bain de bouche", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Après brossage", defaultFrequency: "2 fois/jour" },
  { id: "m20", name: "Pansoral gel", dosage: "Application locale 3 fois/jour", duration: "5 jours", category: "mouthwash", defaultQuantity: "1 tube", defaultDose: "1 application locale", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Après les repas", defaultFrequency: "3 fois/jour" },
  { id: "m_ped4", name: "Pansoral Premières Dents gel", dosage: "Massage gingival 2 à 3 fois/jour", duration: "5 jours", category: "mouthwash", defaultQuantity: "1 tube", defaultDose: "1 application", defaultMoments: ["Matin", "Soir"], defaultMealRelation: "Masser gencive", defaultFrequency: "2 à 3 fois/jour" },
  { id: "m_ped5", name: "Hyalugel Enfant gel buccal", dosage: "Application locale après repas 3 fois/j", duration: "7 jours", category: "mouthwash", defaultQuantity: "1 tube", defaultDose: "1 application", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Après repas", defaultFrequency: "3 fois/jour" },
  { id: "m21", name: "Dynexan gel 2%", dosage: "Application locale gingivale", duration: "5 jours", category: "mouthwash", defaultQuantity: "1 tube", defaultDose: "1 application", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Gingivale", defaultFrequency: "3 fois/jour" },
  { id: "m22", name: "Extranase", dosage: "3 comprimés 3 fois/jour", duration: "5 jours", category: "other", defaultQuantity: "1 boîte", defaultDose: "3 comprimés", defaultMoments: ["Matin", "Midi", "Soir"], defaultMealRelation: "Entre les repas", defaultFrequency: "3 fois/jour" },
  { id: "m23", name: "Daktarin gel buccal", dosage: "1 mesure 4 fois/jour", duration: "10 jours", category: "other", defaultQuantity: "1 tube", defaultDose: "1 cuillère-mesure", defaultMoments: ["Matin", "Midi", "Soir", "Coucher"], defaultMealRelation: "Après repas", defaultFrequency: "4 fois/jour" },
];

export interface PresetModel {
  title: string;
  badge?: string;
  rows: { medicine: string; dosage: string; duration: string }[];
}

export const PRESCRIPTION_PRESETS_ADULT: PresetModel[] = [
  {
    title: "Extraction / Post-opératoire",
    badge: "Chirurgie courante",
    rows: [
      { medicine: "Paracétamol 1g", dosage: "1 boîte — 1 comprimé 3 fois/jour (Matin, Midi, Soir) Si douleur", duration: "5 jours" },
      { medicine: "Ibuprofène 400mg", dosage: "1 boîte — 1 comprimé 3 fois/jour (Matin, Midi, Soir) Pendant repas", duration: "5 jours" },
      { medicine: "Eludril", dosage: "1 flacon — 1 bain de bouche 3 fois/jour (Matin, Midi, Soir) Après brossage", duration: "10 jours" },
    ],
  },
  {
    title: "Infection / Abcès aigu",
    badge: "Infection bactérienne",
    rows: [
      { medicine: "Amoxicilline 1g", dosage: "1 boîte — 1 gélule 2 fois/jour (Matin, Soir) Après repas", duration: "7 jours" },
      { medicine: "Flagyl 500mg", dosage: "1 boîte — 1 comprimé 3 fois/jour (Matin, Midi, Soir) Pendant repas", duration: "7 jours" },
      { medicine: "Paracétamol 1g", dosage: "1 boîte — 1 comprimé Toutes les 6h Si douleur", duration: "5 jours" },
    ],
  },
  {
    title: "Chirurgie & Implantologie",
    badge: "Protocole chirurgical",
    rows: [
      { medicine: "Augmentin 1g", dosage: "1 boîte — 1 sachet 2 fois/jour (Matin, Soir) Pendant repas", duration: "7 jours" },
      { medicine: "Bi-Profenid 150mg", dosage: "1 boîte — 1 comprimé 2 fois/jour (Matin, Soir) Pendant repas", duration: "5 jours" },
      { medicine: "Solupred 20mg", dosage: "1 boîte — 1 comprimé 1 fois/jour (Matin) Le matin au petit-déjeuner", duration: "5 jours" },
      { medicine: "Eludril", dosage: "1 flacon — 1 bain de bouche 3 fois/jour (Matin, Midi, Soir) Après brossage", duration: "10 jours" },
    ],
  },
  {
    title: "Parodontie & Gingivite",
    badge: "Gingivite & Parodonte",
    rows: [
      { medicine: "Rodogyl", dosage: "1 boîte — 2 comprimés 2 fois/jour (Matin, Soir) Pendant repas", duration: "6 jours" },
      { medicine: "Paroex", dosage: "1 flacon — 1 bain de bouche 2 fois/jour (Matin, Soir) Après brossage", duration: "10 jours" },
      { medicine: "Pansoral gel", dosage: "1 tube — 1 application locale 3 fois/jour Après les repas", duration: "5 jours" },
    ],
  },
  {
    title: "Pulpite aiguë & Rage de dents",
    badge: "Antalgie majeure",
    rows: [
      { medicine: "Bi-Profenid 150mg", dosage: "1 boîte — 1 comprimé 2 fois/jour (Matin, Soir) Pendant repas", duration: "4 jours" },
      { medicine: "Paracétamol 1g", dosage: "1 boîte — 1 comprimé Toutes les 6h Si douleur", duration: "5 jours" },
      { medicine: "Ixprim (Tramadol/Paracétamol)", dosage: "1 boîte — 1 comprimé Max 4/jour Si douleur rebelle", duration: "3 jours" },
    ],
  },
];

export const PRESCRIPTION_PRESETS_ENFANTS: PresetModel[] = [
  {
    title: "Infection / Abcès dentaire enfant",
    badge: "Pédiatrie • 2 à 12 ans",
    rows: [
      { medicine: "Amoxicilline sirop 250mg/5ml", dosage: "1 flacon — 1 dose-mesure 3 fois/jour Après repas", duration: "7 jours" },
      { medicine: "Doliprane sirop 2,4%", dosage: "1 flacon — 1 dose-poids 3 à 4 fois/j Toutes les 6h si fièvre", duration: "5 jours" },
    ],
  },
  {
    title: "Avulsion dent de lait / Post-extraction",
    badge: "Dent temporaire",
    rows: [
      { medicine: "Doliprane sirop 2,4%", dosage: "1 flacon — 1 dose-poids 3 à 4 fois/j Si douleur", duration: "3 jours" },
      { medicine: "Pansoral Premières Dents gel", dosage: "1 tube — 1 application 2 à 3 fois/jour Masser gencive", duration: "5 jours" },
    ],
  },
  {
    title: "Douleurs & Poussée dentaire",
    badge: "Premières dents & Éruption",
    rows: [
      { medicine: "Doliprane sirop pédiatrique", dosage: "1 flacon — 1 dose-poids 3 à 4 fois/j Si douleur", duration: "3 jours" },
      { medicine: "Pansoral Premières Dents gel gingival", dosage: "1 tube — 1 application 2 à 3 fois/jour Masser gencive", duration: "5 jours" },
    ],
  },
  {
    title: "Traumatisme & Choc dentaire enfant",
    badge: "Chute / Contusion dentaire",
    rows: [
      { medicine: "Doliprane sirop 2,4%", dosage: "1 flacon — 1 dose-poids 3 à 4 fois/j Si douleur", duration: "4 jours" },
      { medicine: "Advil pédiatrique sirop (Ibuprofène)", dosage: "1 flacon — 1 dose-poids 3 fois/jour Pendant repas", duration: "3 jours" },
    ],
  },
  {
    title: "Gingivostomatite / Aphtose buccale",
    badge: "Lésions & Aphtes",
    rows: [
      { medicine: "Doliprane sirop pédiatrique", dosage: "1 flacon — 1 dose-poids 3 à 4 fois/j Si douleur", duration: "5 jours" },
      { medicine: "Hyalugel Enfant gel buccal", dosage: "1 tube — 1 application 3 fois/jour Après repas", duration: "7 jours" },
      { medicine: "Daktarin gel buccal (si mycose/muguet)", dosage: "1 tube — 1 cuillère-mesure 4 fois/jour Après repas", duration: "7 jours" },
    ],
  },
];

export const PRESCRIPTION_PRESETS = PRESCRIPTION_PRESETS_ADULT;

// Helper function to synthesize structured posology into the formatted prescription text
export const formatPrescriptionDosage = (p: StructuredPosology): string => {
  if (p.posology && p.posology.trim()) {
    return p.posology.trim();
  }
  const detailParts: string[] = [];
  if (p.dose && p.dose.trim()) {
    detailParts.push(p.dose.trim());
  }
  if (p.frequency && p.frequency.trim()) {
    detailParts.push(p.frequency.trim());
  }
  return detailParts.join(" ") || "1 cp 3/j";
};

// Helper function to get default structured posology for a medication item
export const getStructuredMedDefaults = (med: {
  name: string;
  dosage?: string;
  duration?: string;
  defaultQuantity?: string;
  defaultDose?: string;
  defaultMoments?: string[];
  defaultMealRelation?: string;
  defaultFrequency?: string;
}): StructuredPosology => {
  const name = (med.name || "").toLowerCase();
  const dosage = (med.dosage || "").toLowerCase();

  let quantity = med.defaultQuantity || "1 boîte";
  let posology = "1 cp 3/j";
  let dose = med.defaultDose || "1 comprimé";
  let moments = med.defaultMoments || ["Matin", "Midi", "Soir"];
  let mealRelation = med.defaultMealRelation || "Après repas";
  let frequency = med.defaultFrequency || "3 fois/jour";
  let duration = ""; // Non sélectionné par défaut (facultatif)

  if (!med.defaultQuantity) {
    if (name.includes("inj") || dosage.includes("inj")) {
      quantity = "1 inj";
    } else if (
      name.includes("sirop") ||
      name.includes("solution") ||
      name.includes("bain de bouche") ||
      name.includes("eludril") ||
      name.includes("hextril") ||
      name.includes("paroex")
    ) {
      quantity = "1 flacon";
    } else if (name.includes("gel") || name.includes("pommade") || name.includes("crème")) {
      quantity = "1 tube";
    }
  }

  // Posologie par défaut intelligente et concise (ex: 1 cp 2/j, 1 inj 1/j, etc.)
  if (name.includes("inj") || dosage.includes("inj")) {
    posology = "1 inj 1/j";
  } else if (name.includes("rodogyl")) {
    posology = "2 cp 2/j";
  } else if (
    name.includes("amoxicilline") ||
    name.includes("clamoxyl") ||
    name.includes("augmentin") ||
    name.includes("bi-profenid") ||
    name.includes("kétoprofène") ||
    name.includes("spiramycine") ||
    dosage.includes("2 fois")
  ) {
    if (dosage.includes("gélule") || name.includes("amoxicilline") || name.includes("clamoxyl")) {
      posology = "1 gél 2/j";
    } else if (dosage.includes("sachet") || name.includes("augmentin")) {
      posology = "1 sachet 2/j";
    } else {
      posology = "1 cp 2/j";
    }
  } else if (dosage.includes("le matin") || name.includes("solupred") || name.includes("célestène") || dosage.includes("1 fois")) {
    posology = "1 cp 1/j";
  } else if (dosage.includes("bain de bouche") || name.includes("eludril") || name.includes("hextril") || name.includes("paroex")) {
    posology = "1 bain de bouche 3/j";
  } else if (dosage.includes("application") || dosage.includes("massage") || name.includes("gel")) {
    posology = "1 application 3/j";
  } else if (dosage.includes("dose-poids") || dosage.includes("pipette") || name.includes("sirop")) {
    posology = "1 dose-poids 3/j";
  } else if (med.dosage && med.dosage.trim()) {
    let clean = med.dosage;
    if (clean.includes(" — ")) clean = clean.split(" — ").slice(1).join(" — ");
    clean = clean
      .replace(/1 comprimé 3 fois\/jour/gi, "1 cp 3/j")
      .replace(/1 comprimé 2 fois\/jour/gi, "1 cp 2/j")
      .replace(/1 comprimé 1 fois\/jour/gi, "1 cp 1/j")
      .replace(/2 comprimés 2 fois\/jour/gi, "2 cp 2/j")
      .replace(/3 comprimés 3 fois\/jour/gi, "3 cp 3/j")
      .replace(/1 gélule 3 fois\/jour/gi, "1 gél 3/j")
      .replace(/1 gélule 2 fois\/jour/gi, "1 gél 2/j")
      .replace(/1 sachet 2 fois\/jour/gi, "1 sachet 2/j")
      .replace(/1 sachet 3 fois\/jour/gi, "1 sachet 3/j");
    posology = clean.trim();
  }

  return {
    quantity,
    posology,
    dose,
    moments,
    mealRelation,
    frequency,
    duration,
  };
};

export const PACKAGING_OPTIONS = [
  { id: "boite", label: "Boîte" },
  { id: "flacon", label: "Flacon" },
  { id: "inj", label: "Inj" },
  { id: "tube", label: "Tube" },
  { id: "sachet", label: "Sachet" },
];

export const QUICK_QUANTITY_OPTIONS = [
  "1 boîte",
  "2 boîtes",
  "3 boîtes",
  "1 flacon",
  "2 flacons",
  "1 inj",
  "3 inj",
  "8 inj",
];

export const POSOLOGY_LEFT_OPTIONS = [
  "1 cp",
  "2 cp",
  "1 gél",
  "1 inj",
  "1 sachet",
  "1 suppo",
  "1 application",
];

export const POSOLOGY_RIGHT_OPTIONS = [
  "1/j",
  "2/j",
  "3/j",
];

export const POSOLOGY_PRESETS = [
  {
    category: "Comprimés & Gélules",
    options: ["1 cp 1/j", "1 cp 2/j", "1 cp 3/j", "2 cp 2/j", "2 cp 3/j", "1 gél 2/j", "1 gél 3/j"],
  },
  {
    category: "Injections",
    options: ["1 inj 1/j", "1 inj 2/j"],
  },
  {
    category: "Sachets & Suppos",
    options: ["1 sachet 1/j", "1 sachet 2/j", "1 sachet 3/j", "1 suppo 1/j", "1 suppo 2/j"],
  },
  {
    category: "Usage local",
    options: ["1 application 1/j", "1 application 2/j", "1 application 3/j"],
  },
];

export const DURATION_OPTIONS = [
  "3 jours",
  "5 jours",
  "6 jours",
  "7 jours",
  "10 jours",
  "15 jours",
];

export const MedicationSuggestionsPanel: React.FC<MedicationSuggestionsPanelProps> = ({
  prescriptionRows,
  setPrescriptionRows,
}) => {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"meds" | "adult_presets" | "child_presets">("meds");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Active medication currently being inspected/configured in the left table
  const [activeMedName, setActiveMedName] = useState<string | null>(null);

  // Structured posology state for the active medication in the left table
  const [tablePosology, setTablePosology] = useState<StructuredPosology>({
    quantity: "1 boîte",
    posology: "1 cp 3/j",
    dose: "1 comprimé",
    moments: ["Matin", "Midi", "Soir"],
    mealRelation: "Après repas",
    frequency: "3 fois/jour",
    duration: "",
  });

  // Section activement dépliée en bas (Quantité, Posologie, Durée)
  // S'ouvre au clic ou au survol, et affiche les choix déroulants directement en bas
  const [activeExpandedSection, setActiveExpandedSection] = useState<"quantity" | "posology" | "duration" | null>(null);
  const [expandAll, setExpandAll] = useState(false);

  // Références pour la détection du clic en dehors (fermeture automatique au clic dans le vide)
  const quantitySectionRef = useRef<HTMLDivElement>(null);
  const posologySectionRef = useRef<HTMLDivElement>(null);
  const durationSectionRef = useRef<HTMLDivElement>(null);

  // Fermer la section dépliée (Quantité, Posologie, Durée) lors d'un clic en dehors / dans le vide
  useEffect(() => {
    if (!activeExpandedSection && !expandAll) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (!target) return;

      if (activeExpandedSection === "quantity") {
        if (quantitySectionRef.current && !quantitySectionRef.current.contains(target)) {
          setActiveExpandedSection(null);
        }
      } else if (activeExpandedSection === "posology") {
        if (posologySectionRef.current && !posologySectionRef.current.contains(target)) {
          setActiveExpandedSection(null);
        }
      } else if (activeExpandedSection === "duration") {
        if (durationSectionRef.current && !durationSectionRef.current.contains(target)) {
          setActiveExpandedSection(null);
        }
      } else if (expandAll) {
        const isInside =
          (quantitySectionRef.current && quantitySectionRef.current.contains(target)) ||
          (posologySectionRef.current && posologySectionRef.current.contains(target)) ||
          (durationSectionRef.current && durationSectionRef.current.contains(target));
        if (!isInside) {
          setExpandAll(false);
          setActiveExpandedSection(null);
        }
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveExpandedSection(null);
        setExpandAll(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside, true);
    document.addEventListener("touchstart", handleClickOutside, true);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside, true);
      document.removeEventListener("touchstart", handleClickOutside, true);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeExpandedSection, expandAll]);

  // Custom medication input state
  const [customName, setCustomName] = useState("");
  const [customQuantity, setCustomQuantity] = useState("1 boîte");
  const [customDosage, setCustomDosage] = useState("1 cp 3/j");
  const [customDuration, setCustomDuration] = useState("");

  const filledCount = prescriptionRows.filter((r) => r.medicine.trim() !== "").length;

  const handleSelectQuantityAndCount = (unitId: string, count: number) => {
    handleUpdatePosology({ quantity: formatQuantityString(count, unitId) });
    setActiveExpandedSection(null);
    setExpandAll(false);
  };

  const handleSelectQuantityPreset = (qty: string) => {
    handleUpdatePosology({ quantity: qty });
    setActiveExpandedSection(null);
    setExpandAll(false);
  };

  // Helper to parse current posology into left unit and right frequency
  const parseCurrentPosology = (posStr: string) => {
    const norm = (posStr || "").toLowerCase().trim();

    // Find frequency (1/j, 2/j, 3/j)
    let foundFreq = POSOLOGY_RIGHT_OPTIONS.find((f) => norm.includes(f.toLowerCase())) || "1/j";

    // Find unit
    let foundUnit = POSOLOGY_LEFT_OPTIONS.find((u) => {
      const cleanU = u.toLowerCase().replace(/\s+/g, "");
      const cleanNorm = norm.replace(/\s+/g, "");
      return cleanNorm.includes(cleanU) || norm.startsWith(u.toLowerCase());
    });

    if (!foundUnit) {
      if (norm.includes("2 cp") || norm.includes("2cp")) foundUnit = "2 cp";
      else if (norm.includes("gél") || norm.includes("gel")) foundUnit = "1 gél";
      else if (norm.includes("inj")) foundUnit = "1 inj";
      else if (norm.includes("sachet")) foundUnit = "1 sachet";
      else if (norm.includes("suppo")) foundUnit = "1 suppo";
      else if (norm.includes("appl")) foundUnit = "1 application";
      else foundUnit = "1 cp";
    }

    // Retain any tags like "si douleur", "après repas", etc.
    const knownTags = ["si douleur", "après repas", "pendant repas", "le matin", "matin et soir"];
    const matchedTags = knownTags.filter((t) => norm.includes(t.toLowerCase()));
    const extraSuffix = matchedTags.length > 0 ? " " + matchedTags.join(" ") : "";

    return { unit: foundUnit, freq: foundFreq, extra: extraSuffix };
  };

  const handleSelectUnit = (unit: string) => {
    const { freq, extra } = parseCurrentPosology(tablePosology.posology || "");
    const newPosology = `${unit} ${freq}${extra}`.trim();
    handleUpdatePosology({ posology: newPosology });
  };

  const handleSelectFrequency = (freq: string) => {
    const { unit, extra } = parseCurrentPosology(tablePosology.posology || "");
    const newPosology = `${unit} ${freq}${extra}`.trim();
    handleUpdatePosology({ posology: newPosology });
    setActiveExpandedSection(null);
    setExpandAll(false);
  };

  const handleSelectPosology = (pos: string) => {
    handleUpdatePosology({ posology: pos });
    setActiveExpandedSection(null);
    setExpandAll(false);
  };

  const handleSelectDuration = (dur: string) => {
    handleUpdatePosology({ duration: dur });
    setActiveExpandedSection(null);
    setExpandAll(false);
  };

  // Sync activeMedName when prescriptionRows changes, if not set yet
  useEffect(() => {
    if (!activeMedName && prescriptionRows.length > 0 && prescriptionRows[0].medicine.trim()) {
      const firstMedName = prescriptionRows[0].medicine.trim();
      setActiveMedName(firstMedName);
      const match = DEFAULT_DENTAL_MEDS.find(
        (m) => m.name.toLowerCase().trim() === firstMedName.toLowerCase().trim()
      );
      if (match) {
        setTablePosology(getStructuredMedDefaults(match));
      } else {
        setTablePosology(getStructuredMedDefaults({ name: firstMedName, dosage: prescriptionRows[0].dosage, duration: prescriptionRows[0].duration }));
      }
    }
  }, [prescriptionRows, activeMedName]);

  // Handle clicking on a medication from the list
  // "دير على يسار الادوية جدول يتفتح
  // يتفتح عند الضغط على دواء معين
  // يجي فيه كمية وقتاه يشرب وشحال يشرب
  // من هذاك الجدول تقدر تغير الكمية
  // واذا لم تغير وضغطت على دواء اخر معناه هذوك لي مكتوبين في جدول هذوك هوما"
  const handleMedClick = (med: MedicationItem) => {
    setActiveMedName(med.name);

    const existingIdx = prescriptionRows.findIndex(
      (r) => r.medicine.toLowerCase().trim() === med.name.toLowerCase().trim()
    );

    if (existingIdx >= 0) {
      // Already in prescription: load its current values into the table
      const row = prescriptionRows[existingIdx];
      const defaults = getStructuredMedDefaults(med);

      // Extract existing quantity
      let existingQuantity = row.quantity;
      if (!existingQuantity && row.dosage && row.dosage.includes(" — ")) {
        const qMatch = row.dosage.match(/^(\d+\s+(?:boîtes?|flacons?|tubes?|sachets?|unités?|pipettes?))/i);
        if (qMatch) {
          existingQuantity = qMatch[1].trim();
        }
      }

      setTablePosology({
        ...defaults,
        quantity: existingQuantity || defaults.quantity,
        duration: row.duration || defaults.duration,
      });
    } else {
      // Newly clicked medication:
      // Load defaults into table and immediately append/insert into prescriptionRows with defaults!
      const defaults = getStructuredMedDefaults(med);
      setTablePosology(defaults);

      const formattedDosage = formatPrescriptionDosage(defaults);
      const newRow: PrescriptionRow = {
        medicine: med.name,
        dosage: formattedDosage,
        duration: defaults.duration,
        quantity: defaults.quantity,
      };

      if (prescriptionRows.length === 1 && !prescriptionRows[0].medicine.trim()) {
        setPrescriptionRows([newRow]);
      } else {
        setPrescriptionRows([...prescriptionRows, newRow]);
      }
    }
  };

  // Update structured posology in state AND sync immediately to the prescriptionRow
  const handleUpdatePosology = (updates: Partial<StructuredPosology>) => {
    const updated = { ...tablePosology, ...updates };
    setTablePosology(updated);

    if (!activeMedName) return;

    const formattedDosage = formatPrescriptionDosage(updated);
    const updatedDuration = updated.duration;
    const updatedQuantity = updated.quantity;

    setPrescriptionRows((prev) => {
      const idx = prev.findIndex(
        (r) => r.medicine.toLowerCase().trim() === activeMedName.toLowerCase().trim()
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          dosage: formattedDosage,
          duration: updatedDuration,
          quantity: updatedQuantity,
        };
        return copy;
      }
      return prev;
    });
  };

  // Helper to parse quantity: returns { count: number, unitId: string }
  const parseQuantityInfo = (qStr: string): { count: number; unitId: string } => {
    const match = (qStr || "").match(/^(\d+)\s*(.*)$/);
    const count = match ? parseInt(match[1], 10) : 1;
    const rawUnit = (match && match[2] ? match[2] : qStr || "").toLowerCase();
    let unitId = "boite";
    if (rawUnit.includes("flacon")) unitId = "flacon";
    else if (rawUnit.includes("tube")) unitId = "tube";
    else if (rawUnit.includes("sachet")) unitId = "sachet";
    else if (rawUnit.includes("boîte") || rawUnit.includes("boite")) unitId = "boite";
    return { count: Math.max(1, count), unitId };
  };

  const formatQuantityString = (count: number, unitId: string): string => {
    const num = Math.max(1, count);
    switch (unitId) {
      case "flacon":
        return `${num} ${num > 1 ? "flacons" : "flacon"}`;
      case "tube":
        return `${num} ${num > 1 ? "tubes" : "tube"}`;
      case "sachet":
        return `${num} ${num > 1 ? "sachets" : "sachet"}`;
      case "boite":
      default:
        return `${num} ${num > 1 ? "boîtes" : "boîte"}`;
    }
  };

  // Helper to parse dose: returns { count: number, unitId: string }
  const parseDoseInfo = (dStr: string): { count: number; unitId: string } => {
    const match = (dStr || "").match(/^(\d+)\s*(.*)$/);
    const count = match ? parseInt(match[1], 10) : 1;
    const rawUnit = (match && match[2] ? match[2] : dStr || "").toLowerCase();
    let unitId = "comprime";
    if (rawUnit.includes("gélule") || rawUnit.includes("gelule")) unitId = "gelule";
    else if (rawUnit.includes("sachet")) unitId = "sachet";
    else if (rawUnit.includes("cuillère") || rawUnit.includes("cuillere") || rawUnit.includes("mesure")) unitId = "cuillere";
    else if (rawUnit.includes("dose-poids") || rawUnit.includes("poids") || rawUnit.includes("pipette")) unitId = "dose-poids";
    else if (rawUnit.includes("application") || rawUnit.includes("massage")) unitId = "application";
    else if (rawUnit.includes("bain de bouche")) unitId = "bain de bouche";
    else if (rawUnit.includes("tube")) unitId = "tube";
    else if (rawUnit.includes("goutte")) unitId = "gouttes";
    else if (rawUnit.includes("comprimé") || rawUnit.includes("comprime")) unitId = "comprime";
    return { count: Math.max(1, count), unitId };
  };

  const formatDoseString = (count: number, unitId: string): string => {
    const num = Math.max(1, count);
    switch (unitId) {
      case "gelule":
        return `${num} ${num > 1 ? "gélules" : "gélule"}`;
      case "sachet":
        return `${num} ${num > 1 ? "sachets" : "sachet"}`;
      case "cuillere":
        return `${num} ${num > 1 ? "cuillères" : "cuillère"}`;
      case "dose-poids":
        return `${num} ${num > 1 ? "doses-poids" : "dose-poids"}`;
      case "application":
        return `${num} ${num > 1 ? "applications" : "application"}`;
      case "bain de bouche":
        return `${num} ${num > 1 ? "bains de bouche" : "bain de bouche"}`;
      case "tube":
        return `${num} ${num > 1 ? "tubes" : "tube"}`;
      case "gouttes":
        return `${num} ${num > 1 ? "gouttes" : "goutte"}`;
      case "comprime":
      default:
        return `${num} ${num > 1 ? "comprimés" : "comprimé"}`;
    }
  };

  // Quick quantity stepper: + / -
  const handleStepQuantity = (delta: number) => {
    const currentQty = parseQuantityInfo(tablePosology.quantity);
    const newNum = Math.max(1, currentQty.count + delta);
    handleUpdatePosology({ quantity: formatQuantityString(newNum, currentQty.unitId) });
  };

  // Select packaging unit (Boîte, Flacon, Tube, Sachet)
  const handleSelectQuantityUnit = (unitId: string) => {
    const currentQty = parseQuantityInfo(tablePosology.quantity);
    handleUpdatePosology({ quantity: formatQuantityString(currentQty.count, unitId) });
  };

  // Quick dose stepper: + / -
  const handleStepDose = (delta: number) => {
    const currentDose = parseDoseInfo(tablePosology.dose);
    const newNum = Math.max(1, currentDose.count + delta);
    handleUpdatePosology({ dose: formatDoseString(newNum, currentDose.unitId) });
  };

  // Select dose form (Comprimé, Gélule, Sachet, Cuillère, Dose-poids, Application, Bain de bouche, Tube, Gouttes)
  const handleSelectDoseUnit = (unitId: string) => {
    const currentDose = parseDoseInfo(tablePosology.dose);
    handleUpdatePosology({ dose: formatDoseString(currentDose.count, unitId) });
  };

  // Remove the active medication from prescription
  const handleRemoveActiveMed = () => {
    if (!activeMedName) return;
    const remaining = prescriptionRows.filter(
      (r) => r.medicine.toLowerCase().trim() !== activeMedName.toLowerCase().trim()
    );
    setPrescriptionRows(remaining.length > 0 ? remaining : [{ medicine: "", dosage: "", duration: "" }]);

    if (remaining.length > 0 && remaining[0].medicine.trim()) {
      const nextMedName = remaining[0].medicine.trim();
      setActiveMedName(nextMedName);
      const match = DEFAULT_DENTAL_MEDS.find(
        (m) => m.name.toLowerCase().trim() === nextMedName.toLowerCase().trim()
      );
      if (match) {
        setTablePosology(getStructuredMedDefaults(match));
      }
    } else {
      setActiveMedName(null);
    }
  };

  // Clear all prescribed rows
  const handleClearAll = () => {
    setPrescriptionRows([{ medicine: "", dosage: "", duration: "" }]);
    setActiveMedName(null);
  };

  // Apply a preset of rows
  const handleApplyPreset = (presetRows: { medicine: string; dosage: string; duration: string }[]) => {
    setPrescriptionRows(presetRows.map((r) => ({ ...r })));
    if (presetRows.length > 0) {
      const first = presetRows[0];
      setActiveMedName(first.medicine);
      const match = DEFAULT_DENTAL_MEDS.find(
        (m) => m.name.toLowerCase().trim() === first.medicine.toLowerCase().trim()
      );
      if (match) {
        setTablePosology(getStructuredMedDefaults(match));
      } else {
        setTablePosology(getStructuredMedDefaults({ name: first.medicine, dosage: first.dosage, duration: first.duration }));
      }
    }
  };

  // Add custom medication
  const handleAddCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;

    const formattedDosage = `${customQuantity.trim()} — ${customDosage.trim()}`;
    const newRow: PrescriptionRow = {
      medicine: trimmed,
      dosage: formattedDosage,
      duration: customDuration.trim() || "5 jours",
    };

    if (prescriptionRows.length === 1 && !prescriptionRows[0].medicine.trim()) {
      setPrescriptionRows([newRow]);
    } else {
      setPrescriptionRows([...prescriptionRows, newRow]);
    }

    setActiveMedName(trimmed);
    setTablePosology({
      quantity: customQuantity.trim() || "1 boîte",
      posology: customDosage.trim() || "1 cp 3/j",
      dose: "1 comprimé",
      moments: ["Matin", "Midi", "Soir"],
      mealRelation: "Après repas",
      frequency: "3 fois/jour",
      duration: customDuration.trim(),
    });

    setCustomName("");
  };

  // Filtered medications
  const filteredMeds = useMemo(() => {
    return DEFAULT_DENTAL_MEDS.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.dosage.toLowerCase().includes(search.toLowerCase()) ||
        m.duration.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "all" || m.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [search, categoryFilter]);

  // Current active prescription row corresponding to activeMedName
  const currentActiveRow = useMemo(() => {
    if (!activeMedName) return null;
    return prescriptionRows.find(
      (r) => r.medicine.toLowerCase().trim() === activeMedName.toLowerCase().trim()
    );
  }, [prescriptionRows, activeMedName]);

  return (
    <div className="w-full max-w-full flex flex-col shrink-0 select-none">

      {/* Barre des onglets en haut, HORS du cadre du tableau (à l'emplacement de l'ancien titre) */}
      <div className="mb-2.5 flex items-center gap-2 shrink-0 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => setActiveTab("meds")}
          className={`py-2 px-3.5 text-xs font-black rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 shrink-0 ${
            activeTab === "meds"
              ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20"
              : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <Pill size={14} className={activeTab === "meds" ? "text-white" : "text-blue-600"} />
          <span>Médicaments</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("adult_presets")}
          className={`py-2 px-3.5 text-xs font-black rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 shrink-0 ${
            activeTab === "adult_presets"
              ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20"
              : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <User size={14} className={activeTab === "adult_presets" ? "text-white" : "text-blue-600"} />
          <span>Modèles adultes</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("child_presets")}
          className={`py-2 px-3.5 text-xs font-black rounded-xl border transition-all flex items-center gap-2 cursor-pointer shadow-xs active:scale-95 shrink-0 ${
            activeTab === "child_presets"
              ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20"
              : "bg-white border-slate-200/90 text-slate-800 hover:bg-slate-50 hover:border-slate-300"
          }`}
        >
          <Baby size={14} className={activeTab === "child_presets" ? "text-white" : "text-blue-600"} />
          <span>Modèles enfants</span>
        </button>
      </div>

      {/* Main Container Card: Side-by-side Medications (Left) and Posology Table (Right) */}
      <div
        className="w-full max-w-full rounded-2xl p-3 md:p-4 border border-slate-200/90 shadow-lg flex flex-col md:flex-row gap-3 min-h-fit md:min-h-[580px] md:h-[calc(100vh-90px)] shrink-0 text-slate-800 overflow-visible relative"
        dir="ltr"
        style={{ backgroundColor: "#ebf1ee" }}
      >
        {/* ========================================================= */}
        {/* LEFT COLUMN: LISTE DES MÉDICAMENTS (COLONNE UNIQUE - دواء تحت دواء) */}
        {/* ========================================================= */}
        <div className="flex-1 min-w-[280px] flex flex-col border-b md:border-b-0 md:border-r border-slate-200 pb-3 md:pb-0 md:pr-3 overflow-hidden">

          {activeTab === "meds" ? (
            <>
              {/* Search Bar */}
              <div className="relative mb-2 shrink-0">
                <input
                  type="text"
                  placeholder="Chercher un médicament..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl py-1.5 pl-8 pr-7 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all shadow-inner"
                />
                <Search
                  size={13}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {/* Category Filter Pills (Compact) */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1.5 mb-2 shrink-0 custom-scrollbar">
                {[
                  { id: "all", label: "Tous" },
                  { id: "antibiotic", label: "Antibiotiques" },
                  { id: "analgesic", label: "Antalgiques" },
                  { id: "mouthwash", label: "Bains de bouche" },
                  { id: "corticoid", label: "Corticoïdes" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg transition-all shrink-0 cursor-pointer ${
                      categoryFilter === cat.id
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Single Column Medication List: دواء تحت دواء (Pas de deux rangées) */}
              <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar min-h-[200px]">
                {filteredMeds.length > 0 ? (
                  <div className="flex flex-col gap-1.5">
                    {filteredMeds.map((med, medIdx) => {
                      const isPrescribed = prescriptionRows.some(
                        (r) => r.medicine.toLowerCase().trim() === med.name.toLowerCase().trim()
                      );
                      const isActiveInTable =
                        activeMedName?.toLowerCase().trim() === med.name.toLowerCase().trim();

                      return (
                        <button
                          key={`${med.id || "med"}-${medIdx}`}
                          type="button"
                          onClick={() => handleMedClick(med)}
                          className={`group text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer active:scale-[0.99] shadow-xs ${
                            isActiveInTable
                              ? "bg-blue-50/95 border-blue-500 ring-2 ring-blue-500/25 shadow-xs"
                              : isPrescribed
                              ? "bg-emerald-50/80 border-emerald-400 hover:border-emerald-500 hover:bg-emerald-50"
                              : "bg-white hover:bg-blue-50/40 border-slate-200/90 hover:border-blue-400 hover:shadow-sm"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[13px] font-black uppercase tracking-wide leading-tight truncate ${
                                isActiveInTable
                                  ? "text-blue-900"
                                  : isPrescribed
                                  ? "text-emerald-950"
                                  : "text-slate-800 group-hover:text-blue-700"
                              }`}
                            >
                              {med.name}
                            </div>
                            <div
                              className={`text-[10px] font-bold truncate mt-0.5 ${
                                isActiveInTable
                                  ? "text-blue-600"
                                  : isPrescribed
                                  ? "text-emerald-700"
                                  : "text-slate-500 group-hover:text-slate-600"
                              }`}
                            >
                              {med.dosage}
                            </div>
                          </div>

                          <div
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                              isPrescribed
                                ? "bg-emerald-600 text-white shadow-xs"
                                : isActiveInTable
                                ? "border border-blue-300 bg-white text-blue-600"
                                : "border border-slate-200 bg-slate-50 text-slate-400 group-hover:text-blue-600 group-hover:bg-blue-50 group-hover:border-blue-300"
                            }`}
                          >
                            {isPrescribed ? (
                              <Check size={12} className="stroke-[3]" />
                            ) : (
                              <Plus size={12} className="stroke-[2.5]" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-8 text-center text-xs font-bold text-slate-400">
                    Aucun médicament trouvé
                  </div>
                )}
              </div>

              {/* Custom Medication Form (Surélevé avec marge inférieure) */}
              <div className="pt-2.5 pb-2 px-2.5 mt-3 mb-5 border border-slate-200/90 bg-white/90 rounded-2xl shrink-0 space-y-1.5 shadow-xs">
                <span className="text-[10px] font-black uppercase tracking-wider block" style={{ color: "#000307" }}>
                  Ajouter un médicament personnalisé
                </span>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Nom du médicament..."
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleAddCustom();
                    }}
                    className="flex-1 bg-white border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-100 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all shadow-xs"
                  />
                  <input
                    type="text"
                    placeholder="Qté..."
                    value={customQuantity}
                    onChange={(e) => setCustomQuantity(e.target.value)}
                    className="w-20 bg-white border border-slate-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-100 rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none transition-all shadow-xs text-center"
                    style={{ color: "#02060e" }}
                  />
                  <button
                    type="button"
                    onClick={handleAddCustom}
                    disabled={!customName.trim()}
                    className="bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-40 text-white font-black px-3 py-1.5 rounded-xl text-xs flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-xs"
                    title="Ajouter à l'ordonnance et ouvrir dans le tableau"
                  >
                    <Plus size={14} className="stroke-[3]" />
                  </button>
                </div>
              </div>
            </>
          ) : activeTab === "adult_presets" ? (
            /* Modèles Adultes Tab */
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar min-h-[300px]">
              <div className="text-[10px] font-bold text-slate-500 mb-1 flex items-center justify-between">
                <span>Modèles d'ordonnances pour adultes :</span>
                <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  {PRESCRIPTION_PRESETS_ADULT.length} modèles
                </span>
              </div>
              {PRESCRIPTION_PRESETS_ADULT.map((preset, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-slate-50 hover:bg-blue-50/50 border border-slate-200 hover:border-blue-300 rounded-xl transition-all space-y-1.5 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span className="text-[11px] font-black uppercase text-slate-800 group-hover:text-blue-700 transition-colors">
                        {preset.title}
                      </span>
                      {preset.badge && (
                        <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-blue-100 text-blue-700">
                          {preset.badge}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset(preset.rows)}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-black px-2.5 py-1 rounded-lg text-[9px] uppercase tracking-wider transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                    >
                      Appliquer
                    </button>
                  </div>
                  <div className="space-y-0.5 border-t border-slate-200/60 pt-1">
                    {preset.rows.map((r, i) => (
                      <div key={i} className="text-[10px] text-slate-600 flex items-center gap-1 flex-wrap">
                        <span className="font-bold text-blue-600">•</span>
                        <span className="font-bold text-slate-800">{r.medicine}</span>
                        <span className="text-slate-400 text-[9px]">({r.dosage})</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Modèles Enfants Tab */
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar min-h-[300px]">
              <div className="text-[10px] font-bold text-slate-500 mb-1 flex items-center justify-between">
                <span>Modèles d'ordonnances pédiatriques :</span>
                <span className="text-[9px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  {PRESCRIPTION_PRESETS_ENFANTS.length} modèles
                </span>
              </div>
              {PRESCRIPTION_PRESETS_ENFANTS.map((preset, idx) => (
                <div
                  key={idx}
                  className="p-2.5 bg-slate-50 hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 rounded-xl transition-all space-y-1.5 group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span className="text-[11px] font-black uppercase text-slate-800 group-hover:text-emerald-700 transition-colors">
                        {preset.title}
                      </span>
                      {preset.badge && (
                        <span className="text-[8px] font-bold px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800">
                          {preset.badge}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset(preset.rows)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-2.5 py-1 rounded-lg text-[9px] uppercase tracking-wider transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                    >
                      Appliquer
                    </button>
                  </div>
                  <div className="space-y-0.5 border-t border-slate-200/60 pt-1">
                    {preset.rows.map((r, i) => (
                      <div key={i} className="text-[10px] text-slate-600 flex items-center gap-1 flex-wrap">
                        <span className="font-bold text-emerald-600">•</span>
                        <span className="font-bold text-slate-800">{r.medicine}</span>
                        <span className="text-slate-400 text-[9px]">({r.dosage})</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN: TABLEAU DE POSOLOGIE & QUANTITÉ              */}
        {/* ========================================================= */}
        <div className="w-full md:w-[360px] lg:w-[390px] shrink-0 flex flex-col overflow-visible relative">
          {activeMedName ? (
            /* Table Body for Active Medication */
            <div className="flex-1 overflow-y-auto pr-1 space-y-3.5 custom-scrollbar text-xs">
              {/* Active Medication Banner */}
              <div className="p-3.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/80 rounded-2xl flex items-center justify-between gap-2.5 shadow-xs shrink-0 mb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Pill size={15} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-black text-blue-900 text-xs md:text-sm uppercase tracking-wide truncate">
                      {activeMedName}
                    </div>
                    <div className="text-[10px] font-bold text-blue-600 flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>Présent sur l'ordonnance</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 1: QUANTITÉ (Boîte de saisie directe avec suggestions déroulantes) */}
              {(() => {
                const isExpanded = expandAll || activeExpandedSection === "quantity";
                return (
                  <div
                    ref={quantitySectionRef}
                    className={`mt-3 rounded-2xl transition-all border p-3 space-y-2 shadow-xs ${
                      isExpanded
                        ? "ring-2 ring-emerald-300"
                        : ""
                    }`}
                    style={{
                      backgroundColor: "#8bed98",
                      borderColor: "#06924c",
                    }}
                  >
                    {/* Titre / Label du champ */}
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs md:text-sm font-black uppercase tracking-wider text-slate-800">
                        <span className="w-2 h-4 bg-blue-600 rounded-full inline-block shrink-0"></span>
                        <span>Quantité</span>
                      </label>
                      {tablePosology.quantity && (
                        <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                          {tablePosology.quantity}
                        </span>
                      )}
                    </div>

                    {/* Champ de saisie direct (Input Box) */}
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={tablePosology.quantity || ""}
                        onChange={(e) => handleUpdatePosology({ quantity: e.target.value })}
                        onClick={() => setActiveExpandedSection("quantity")}
                        onFocus={() => setActiveExpandedSection("quantity")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setActiveExpandedSection(null);
                            setExpandAll(false);
                          }
                        }}
                        placeholder="Saisir ou choisir une quantité (ex: 1 boîte, 2 flacons...)"
                        className="w-full bg-white border border-slate-300 hover:border-blue-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 rounded-xl pl-3 pr-16 py-2.5 text-xs md:text-sm font-black text-slate-900 shadow-xs outline-none transition-all placeholder:font-normal placeholder:text-slate-400"
                      />
                      <div className="absolute right-2 flex items-center gap-0.5">
                        {tablePosology.quantity && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdatePosology({ quantity: "" });
                            }}
                            className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Effacer"
                          >
                            <X size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveExpandedSection((prev) => (prev === "quantity" ? null : "quantity"));
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          title={isExpanded ? "Fermer les options" : "Ouvrir les options"}
                        >
                          <ChevronDown
                            size={16}
                            className={`transition-transform duration-200 ${isExpanded ? "rotate-180 text-blue-600" : ""}`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Options déroulantes dépliées SOUS le champ */}
                    {isExpanded && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-2 animate-in fade-in duration-150">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 px-0.5">
                          Suggestions rapides :
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                          {QUICK_QUANTITY_OPTIONS.map((opt, optIdx) => {
                            const isSelected =
                              tablePosology.quantity.toLowerCase().trim() === opt.toLowerCase().trim();
                            return (
                              <button
                                key={`${opt}-${optIdx}`}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleSelectQuantityPreset(opt)}
                                className={`text-xs font-bold py-2 px-2.5 rounded-xl border transition-all cursor-pointer text-center active:scale-95 truncate ${
                                  isSelected
                                    ? "bg-blue-600 border-blue-600 text-white shadow-xs font-black scale-[1.02]"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300"
                                }`}
                                title={opt}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* SECTION 2: POSOLOGIE (Boîte de saisie directe avec tableau de sélection en 2 colonnes) */}
              {(() => {
                const isExpanded = expandAll || activeExpandedSection === "posology";
                const currentPosology = tablePosology.posology || "1 cp 3/j";
                const { unit: currentUnit, freq: currentFreq } = parseCurrentPosology(currentPosology);
                return (
                  <div
                    ref={posologySectionRef}
                    className={`rounded-2xl transition-all border p-3 space-y-2 shadow-xs ${
                      isExpanded
                        ? "ring-2 ring-emerald-300"
                        : ""
                    }`}
                    style={{
                      backgroundColor: "#8bed98",
                      borderColor: "#06924c",
                    }}
                  >
                    {/* Titre / Label du champ */}
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs md:text-sm font-black uppercase tracking-wider text-slate-800">
                        <span className="w-2 h-4 bg-indigo-600 rounded-full inline-block shrink-0"></span>
                        <span>Posologie</span>
                      </label>
                      {tablePosology.posology && (
                        <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 truncate max-w-[180px]">
                          {tablePosology.posology}
                        </span>
                      )}
                    </div>

                    {/* Champ de saisie direct (Input Box) */}
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={tablePosology.posology || ""}
                        onChange={(e) => handleUpdatePosology({ posology: e.target.value })}
                        onClick={() => setActiveExpandedSection("posology")}
                        onFocus={() => setActiveExpandedSection("posology")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setActiveExpandedSection(null);
                            setExpandAll(false);
                          }
                        }}
                        placeholder="Saisir ou choisir une posologie (ex: 1 cp 2/j, 1 inj 1/j...)"
                        className="w-full bg-white border border-slate-300 hover:border-indigo-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100 rounded-xl pl-3 pr-16 py-2.5 text-xs md:text-sm font-black text-slate-900 shadow-xs outline-none transition-all placeholder:font-normal placeholder:text-slate-400"
                      />
                      <div className="absolute right-2 flex items-center gap-0.5">
                        {tablePosology.posology && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpdatePosology({ posology: "" });
                            }}
                            className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Effacer"
                          >
                            <X size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveExpandedSection((prev) => (prev === "posology" ? null : "posology"));
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          title={isExpanded ? "Fermer les options" : "Ouvrir les options"}
                        >
                          <ChevronDown
                            size={16}
                            className={`transition-transform duration-200 ${isExpanded ? "rotate-180 text-indigo-600" : ""}`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Options déroulantes dépliées SOUS le champ : Tableau 2 colonnes */}
                    {isExpanded && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-2 animate-in fade-in duration-150">
                        {/* TABLEAU POSOLOGIE : GAUCHE (1cp, 2 cp, 1gel, 1 inj, 1 sachet, 1 suppo, 1 application) & DROITE (1/j, 2/j, 3/j) */}
                        <div className="grid grid-cols-12 gap-2">
                          {/* Colonne GAUCHE (Forme / Unité) */}
                          <div className="col-span-7 bg-white rounded-xl border border-slate-200 p-2 shadow-xs flex flex-col">
                            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 pb-1.5 mb-1.5 border-b border-slate-100">
                              <span>Prise / Forme</span>
                            </div>
                            <div className="flex flex-col gap-1">
                              {POSOLOGY_LEFT_OPTIONS.map((unitOpt, unitIdx) => {
                                const isSelected = currentUnit === unitOpt;
                                return (
                                  <button
                                    key={`${unitOpt}-${unitIdx}`}
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleSelectUnit(unitOpt)}
                                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-between active:scale-[0.98] ${
                                      isSelected
                                        ? "bg-indigo-600 text-white shadow-xs font-black scale-[1.01]"
                                        : "bg-slate-50/80 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/70"
                                    }`}
                                  >
                                    <span>{unitOpt}</span>
                                    {isSelected && <Check size={13} className="text-white shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Colonne DROITE (Fréquence : 1/j, 2/j, 3/j) */}
                          <div className="col-span-5 bg-white rounded-xl border border-slate-200 p-2 shadow-xs flex flex-col">
                            <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 pb-1.5 mb-1.5 border-b border-slate-100">
                              <span>Fréquence</span>
                            </div>
                            <div className="flex flex-col gap-1.5 flex-1 justify-start">
                              {POSOLOGY_RIGHT_OPTIONS.map((freqOpt, freqIdx) => {
                                const isSelected = currentFreq === freqOpt;
                                return (
                                  <button
                                    key={`${freqOpt}-${freqIdx}`}
                                    type="button"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleSelectFrequency(freqOpt)}
                                    className={`w-full py-3 px-2.5 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center justify-between active:scale-[0.98] ${
                                      isSelected
                                        ? "bg-indigo-600 text-white shadow-xs font-black scale-[1.01]"
                                        : "bg-slate-50/80 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/70"
                                    }`}
                                    title={`Choisir ${freqOpt} et fermer`}
                                  >
                                    <span>{freqOpt}</span>
                                    {isSelected ? (
                                      <Check size={13} className="text-white shrink-0" />
                                    ) : (
                                      <span className="text-[10px] text-slate-400">➔</span>
                                    )}
                                  </button>
                                );
                              })}

                              <div className="mt-auto pt-2 text-[10px] text-slate-400 text-center font-medium leading-tight">
                                Clique pour valider &amp; fermer
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* SECTION 3: DURÉE DE TRAITEMENT (Boîte de saisie directe avec suggestions déroulantes) */}
              {(() => {
                const isExpanded = expandAll || activeExpandedSection === "duration";
                return (
                  <div
                    ref={durationSectionRef}
                    className={`rounded-2xl transition-all border p-3 space-y-2 shadow-xs ${
                      isExpanded
                        ? "ring-2 ring-emerald-300"
                        : ""
                    }`}
                    style={{
                      backgroundColor: "#8bed98",
                      borderColor: "#06924c",
                    }}
                  >
                    {/* Titre / Label du champ */}
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-xs md:text-sm font-black uppercase tracking-wider text-slate-800">
                        <Calendar size={14} className="text-blue-600 shrink-0" />
                        <span>Durée de traitement</span>
                      </label>
                      {tablePosology.duration && tablePosology.duration.trim() ? (
                        <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                          {tablePosology.duration}
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 italic">
                          Non spécifiée
                        </span>
                      )}
                    </div>

                    {/* Champ de saisie direct (Input Box) */}
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={tablePosology.duration || ""}
                        onChange={(e) => handleUpdatePosology({ duration: e.target.value })}
                        onClick={() => setActiveExpandedSection("duration")}
                        onFocus={() => setActiveExpandedSection("duration")}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setActiveExpandedSection(null);
                            setExpandAll(false);
                          }
                        }}
                        placeholder="Saisir ou choisir une durée (ex: 5 jours, 7 jours...)"
                        className="w-full bg-white border border-slate-300 hover:border-blue-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 rounded-xl pl-3 pr-16 py-2.5 text-xs md:text-sm font-black text-slate-900 shadow-xs outline-none transition-all placeholder:font-normal placeholder:text-slate-400"
                      />
                      <div className="absolute right-2 flex items-center gap-0.5">
                        {tablePosology.duration && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectDuration("");
                            }}
                            className="p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Effacer la durée"
                          >
                            <X size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveExpandedSection((prev) => (prev === "duration" ? null : "duration"));
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          title={isExpanded ? "Fermer les options" : "Ouvrir les options"}
                        >
                          <ChevronDown
                            size={16}
                            className={`transition-transform duration-200 ${isExpanded ? "rotate-180 text-blue-600" : ""}`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Options déroulantes dépliées SOUS le champ */}
                    {isExpanded && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-2 animate-in fade-in duration-150">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 px-0.5">
                          Suggestions rapides :
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {DURATION_OPTIONS.map((dur, durIdx) => {
                            const isSelected =
                              Boolean(tablePosology.duration && tablePosology.duration.trim()) &&
                              tablePosology.duration.toLowerCase().trim() === dur.toLowerCase().trim();
                            return (
                              <button
                                key={`${dur}-${durIdx}`}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleSelectDuration(isSelected ? "" : dur)}
                                className={`text-xs md:text-sm py-2 px-1 rounded-xl border transition-all cursor-pointer text-center active:scale-95 ${
                                  isSelected
                                    ? "bg-blue-600 border-blue-600 text-white shadow-xs font-black"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100 font-bold"
                                }`}
                              >
                                {dur}
                              </button>
                            );
                          })}
                        </div>

                        {tablePosology.duration && tablePosology.duration.trim() && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleSelectDuration("")}
                            className="w-full py-1.5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <X size={12} />
                            <span>Ne pas afficher de durée sur l'ordonnance</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          ) : (
            /* Empty Table State when no medication is active */
            <div className="flex-1 flex flex-col items-center justify-center p-4 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shadow-inner">
                <TableIcon size={22} className="stroke-[2]" />
              </div>
              <div className="space-y-1">
                <h5 className="text-xs font-black uppercase tracking-wide text-slate-700">
                  Aucun médicament actif
                </h5>
                <p className="text-[10px] text-slate-400 font-medium max-w-[220px]">
                  Cliquez sur un médicament à gauche pour ouvrir sa posologie, régler la quantité et les moments de prise.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MedicationSuggestionsPanel;
