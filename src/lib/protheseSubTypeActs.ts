export interface ProtheseSubTypeActItem {
  name: string;
  category: "Prothèse";
  defaultPrice: number;
  prices: number[];
}

export const PROTHESE_TOTALE_MAIN_STEPS: ProtheseSubTypeActItem[] = [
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

export const PROTHESE_TOTALE_FOLLOWUP_STEPS: ProtheseSubTypeActItem[] = [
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

export const PROTHESE_TOTALE_ALL_STEPS: ProtheseSubTypeActItem[] = [
  ...PROTHESE_TOTALE_MAIN_STEPS,
  ...PROTHESE_TOTALE_FOLLOWUP_STEPS,
];

export const PROTHESE_TOTALE_MAIN_STEP_NAMES = new Set(
  PROTHESE_TOTALE_MAIN_STEPS.map((s) => s.name.toLowerCase())
);

export const PROTHESE_PARTIELLE_MAIN_ACTS: ProtheseSubTypeActItem[] = [
  {
    name: "Empreinte primaire (PAP)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 3000, 4000, 5000],
  },
  {
    name: "Empreinte secondaire / PEI (PAP)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 5000, 8000, 10000],
  },
  {
    name: "Essayage châssis / Enregistrement RIM (PAP)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 5000, 10000],
  },
  {
    name: "Essayage esthétique sur cire (PAP)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 5000, 10000],
  },
  {
    name: "Prothèse partielle en résine (PAP)",
    category: "Prothèse",
    defaultPrice: 25000,
    prices: [20000, 25000, 30000],
  },
  {
    name: "Prothèse partielle sur stellite",
    category: "Prothèse",
    defaultPrice: 35000,
    prices: [30000, 35000, 40000, 45000],
  },
  {
    name: "Prothèse partielle flexible (Valplast)",
    category: "Prothèse",
    defaultPrice: 35000,
    prices: [30000, 35000, 40000],
  },
];

export const PROTHESE_PARTIELLE_FOLLOWUP_ACTS: ProtheseSubTypeActItem[] = [
  {
    name: "Pose et livraison (PAP)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 20000, 25000, 35000],
  },
  {
    name: "Contrôle et retouches (PAP)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 1000, 2000, 3000],
  },
  {
    name: "Ajout de dent sur prothèse partielle",
    category: "Prothèse",
    defaultPrice: 4000,
    prices: [3000, 4000, 5000, 6000],
  },
  {
    name: "Réparation / Ajout de crochet (PAP)",
    category: "Prothèse",
    defaultPrice: 4000,
    prices: [3000, 4000, 5000],
  },
  {
    name: "Rebasage prothèse partielle",
    category: "Prothèse",
    defaultPrice: 5000,
    prices: [4000, 5000, 6000, 8000],
  },
  {
    name: "Prothèse partielle provisoire (PAP)",
    category: "Prothèse",
    defaultPrice: 8000,
    prices: [5000, 8000, 10000, 15000],
  },
];

export const PROTHESE_PARTIELLE_ALL_ACTS: ProtheseSubTypeActItem[] = [
  ...PROTHESE_PARTIELLE_MAIN_ACTS,
  ...PROTHESE_PARTIELLE_FOLLOWUP_ACTS,
];

export const PROTHESE_PARTIELLE_MAIN_ACT_NAMES = new Set(
  PROTHESE_PARTIELLE_MAIN_ACTS.map((a) => a.name.toLowerCase())
);

export const BRIDGE_MAIN_ACTS: ProtheseSubTypeActItem[] = [
  {
    name: "Préparation et empreinte (Bridge)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 3000, 5000, 8000],
  },
  {
    name: "Bridge provisoire",
    category: "Prothèse",
    defaultPrice: 8000,
    prices: [5000, 8000, 10000, 15000],
  },
  {
    name: "Essayage armature / biscuit (Bridge)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 3000, 5000],
  },
  {
    name: "Bridge céramo-métallique (CCM)",
    category: "Prothèse",
    defaultPrice: 45000,
    prices: [35000, 45000, 55000, 65000],
  },
  {
    name: "Bridge zircone",
    category: "Prothèse",
    defaultPrice: 60000,
    prices: [50000, 60000, 75000, 90000],
  },
  {
    name: "Bridge E-max / tout céramique",
    category: "Prothèse",
    defaultPrice: 70000,
    prices: [55000, 70000, 85000],
  },
  {
    name: "Bridge collé (Maryland)",
    category: "Prothèse",
    defaultPrice: 30000,
    prices: [25000, 30000, 35000],
  },
];

export const BRIDGE_FOLLOWUP_ACTS: ProtheseSubTypeActItem[] = [
  {
    name: "Inlay-core / Faux moignon (Bridge)",
    category: "Prothèse",
    defaultPrice: 8000,
    prices: [6000, 8000, 10000],
  },
  {
    name: "Scellement définitif (Bridge)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 3000, 5000],
  },
  {
    name: "Rescellement de bridge",
    category: "Prothèse",
    defaultPrice: 3000,
    prices: [2000, 3000, 4000, 5000],
  },
  {
    name: "Dépose / Démontage de bridge",
    category: "Prothèse",
    defaultPrice: 4000,
    prices: [3000, 4000, 5000, 6000],
  },
  {
    name: "Contrôle et réglage occlusal (Bridge)",
    category: "Prothèse",
    defaultPrice: 0,
    prices: [0, 1000, 2000, 3000],
  },
];

export const BRIDGE_ALL_ACTS: ProtheseSubTypeActItem[] = [
  ...BRIDGE_MAIN_ACTS,
  ...BRIDGE_FOLLOWUP_ACTS,
];

export const BRIDGE_MAIN_ACT_NAMES = new Set(
  BRIDGE_MAIN_ACTS.map((a) => a.name.toLowerCase())
);

export interface ProtheseSubTypeContextInput {
  isGeneralAct?: boolean;
  category?: string;
  specialtySubType?: string;
  initialTreatment?: {
    type?: string;
    acte_realise?: string;
    description?: string;
  } | null;
}

export function isProthesePartielleModalContext(
  input: ProtheseSubTypeContextInput
): boolean {
  if (input.isGeneralAct) return false;
  const sub = (input.specialtySubType || "").trim().toLowerCase();
  if (sub === "prothèse partielle" || sub === "prothese partielle") {
    return true;
  }
  if (sub) return false;
  if (input.category === "Prothèse" && input.initialTreatment) {
    const text = `${input.initialTreatment.description || ""} ${input.initialTreatment.acte_realise || ""}`.toLowerCase();
    if (/implant|زرع|totale|total|\bpac\b|compl[èe]te|طقم كامل/.test(text)) {
      return false;
    }
    return /\b(partielle|partiel|pap|stellite|adjointe|valplast)\b|طقم جزئي/.test(
      text
    );
  }
  return false;
}

export function isBridgeModalContext(
  input: ProtheseSubTypeContextInput
): boolean {
  if (input.isGeneralAct) return false;
  const sub = (input.specialtySubType || "").trim().toLowerCase();
  if (sub === "bridge") {
    return true;
  }
  if (sub) return false;
  if (input.category === "Prothèse" && input.initialTreatment) {
    const text = `${input.initialTreatment.description || ""} ${input.initialTreatment.acte_realise || ""}`.toLowerCase();
    if (
      /implant|زرع|totale|total|\bpac\b|compl[èe]te|partielle|partiel|\bpap\b|stellite|adjointe|valplast/.test(
        text
      )
    ) {
      return false;
    }
    return /\b(bridge|bridges|couronne|crown|maryland|inlay-core|faux moignon)\b|جسر/.test(
      text
    );
  }
  return false;
}
