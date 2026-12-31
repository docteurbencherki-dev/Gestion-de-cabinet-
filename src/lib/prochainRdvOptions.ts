import { IMPLANT_ALL_ACTS } from "./implantActs";
import { BRIDGE_ALL_ACTS, PROTHESE_PARTIELLE_ALL_ACTS } from "./protheseSubTypeActs";

export const PROTHESE_TOTALE_PROCHAIN_RDV_OPTIONS: string[] = [
  "Empreinte primaire",
  "Empreinte secondaire (PEI)",
  "Enregistrement de l'occlusion (RIM)",
  "Choix de la teinte et des dents",
  "Essayage esthétique sur cire",
  "Pose et livraison",
  "Contrôle et retouches",
  "Rebasage",
  "Réparation de prothèse",
  "Prothèse provisoire",
];

export const PROTHESE_GENERAL_FOLLOWUP_OPTIONS: string[] = [
  "Empreinte primaire",
  "Empreinte secondaire (PEI)",
  "Enregistrement de l'occlusion (RIM)",
  "Essayage esthétique sur cire",
  "Essayage armature / biscuit",
  "Pose et livraison",
  "Scellement définitif",
  "Contrôle et retouches",
  "Rebasage",
  "Réparation de prothèse",
];

export const PARODONTOLOGIE_FOLLOWUP_OPTIONS: string[] = [
  "Détartrage et polissage",
  "Surfaçage radiculaire",
  "Curetage parodontal",
  "Irrigation sous-gingivale",
  "Réévaluation parodontale",
  "Maintenance parodontale",
  "Contrôle de cicatrisation gingivale",
  "Dépose de sutures",
  "Attelle de contention parodontale",
  "Gingivectomie",
  "Greffe gingivale",
];

export const ESTHETIQUE_SUBTYPE_FOLLOWUP_OPTIONS: Record<string, string[]> = {
  Facette: [
    "Préparation et prise d'empreinte facette",
    "Facette provisoire",
    "Essayage facette",
    "Collage facette céramique",
    "Collage facette E-max",
    "Facette composite",
    "Contrôle & polissage facette",
  ],
  Blanchiment: [
    "Blanchiment au fauteuil (1ère séance)",
    "Blanchiment au fauteuil (2ème séance)",
    "Prise d'empreinte gouttières",
    "Remise gouttières & gel (ambulatoire)",
    "Blanchiment interne (dent dévitalisée)",
    "Retouche éclaircissement",
    "Polissage & désensibilisation",
    "Contrôle teinte et sensibilité",
  ],
  "Composite esthétique": [
    "Restauration esthétique antérieure",
    "Fermeture de diastème",
    "Stratification composite esthétique",
    "Remodelage amélaire / coronoplastie",
    "Micro-abrasion de l'émail",
    "Infiltration résineuse (ICON)",
    "Polissage esthétique",
    "Contrôle & polissage esthétique",
  ],
  "Bijou dentaire": [
    "Pose de bijou dentaire (strass)",
    "Pose de cristal / diamant dentaire",
    "Recollage de bijou dentaire",
    "Dépose de bijou dentaire & polissage",
    "Contrôle tenue bijou dentaire",
  ],
  Gingivoplastie: [
    "Gingivoplastie esthétique",
    "Correction du sourire gingival",
    "Dépigmentation gingivale",
    "Élongation coronaire esthétique",
    "Contrôle cicatrisation gingivale",
    "Dépose de sutures",
  ],
};

export const ESTHETIQUE_FOLLOWUP_OPTIONS: string[] = [
  "Essayage facette",
  "Collage facette céramique",
  "Blanchiment au fauteuil (2ème séance)",
  "Remise gouttières & gel (ambulatoire)",
  "Stratification composite esthétique",
  "Contrôle & polissage esthétique",
  "Contrôle cicatrisation gingivale",
  "Contrôle",
];

export const ORTHODONTIE_FOLLOWUP_OPTIONS: string[] = [
  "Activation / Contrôle ODF",
  "Changement d'arc",
  "Collage arcade inférieure",
  "Contention orthodontique",
  "Contrôle ODF",
];

export const COURONNE_FOLLOWUP_OPTIONS: string[] = [
  "Préparation et prise d'empreinte",
  "Couronne provisoire",
  "Essayage chape / biscuit",
  "Scellement définitif",
  "Contrôle occlusal",
];

export const CHIRURGIE_FOLLOWUP_OPTIONS: string[] = [
  "Contrôle post-opératoire",
  "Dépose de sutures",
  "Contrôle de cicatrisation",
  "Contrôle",
];

export const GENERAL_ACT_FOLLOWUP_OPTIONS: string[] = [
  "Contrôle",
  "Suivi clinique",
  "Détartrage et polissage",
  "Bilan de contrôle",
];

export const VISITE_URGENCE_FOLLOWUP_OPTIONS: string[] = [
  "Contrôle",
  "Soins dentaires",
  "Traitement canalaire",
  "Détartrage et polissage",
  "Extraction simple",
];

export const SOIN_FOLLOWUP_DEFAULTS: string[] = [
  "Obturation définitive",
  "Traitement canalaire",
  "Préparation / Empreinte",
  "Pose de couronne",
  "Contrôle",
];

export interface ProchainRdvContextInput {
  isGeneralAct?: boolean;
  category?: string;
  selectedBox?: string | null;
  initialTreatmentType?: string | null;
  activeEsthetiqueSubType?: string | null;
  isProtheseTotaleContext?: boolean;
  isProthesePartielleContext?: boolean;
  isBridgeContext?: boolean;
  isImplantOnlyContext?: boolean;
  actsForSelectedBox?: Array<{ name: string }>;
  soinActNames?: string[];
}

function deduplicateLabels(labels: string[]): string[] {
  const seen = new Set<string>();
  const combined: string[] = [];
  for (const label of labels) {
    const trimmed = (label || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(trimmed);
  }
  return combined;
}

export function isProtheseProchainRdvContext(
  input: ProchainRdvContextInput
): boolean {
  if (input.isGeneralAct) return false;
  return Boolean(
    input.isProtheseTotaleContext ||
      input.isProthesePartielleContext ||
      input.isBridgeContext ||
      input.isImplantOnlyContext ||
      input.selectedBox === "Prothèse" ||
      input.category === "Prothèse" ||
      input.initialTreatmentType === "Prothèse"
  );
}

function resolveActiveSpecialtyCategory(input: ProchainRdvContextInput): string {
  if (input.isGeneralAct) return "Autre acte général";
  if (input.activeEsthetiqueSubType) return "Esthétique";
  return (
    input.selectedBox ||
    input.initialTreatmentType ||
    input.category ||
    "Soin dentaire"
  );
}

export function resolveProchainRdvActeOptions(
  input: ProchainRdvContextInput
): string[] {
  const boxActNames = (input.actsForSelectedBox || []).map((a) => a.name);

  if (isProtheseProchainRdvContext(input)) {
    if (input.isProtheseTotaleContext) {
      return deduplicateLabels(
        boxActNames.length > 0
          ? boxActNames
          : PROTHESE_TOTALE_PROCHAIN_RDV_OPTIONS
      );
    }
    if (input.isProthesePartielleContext) {
      return deduplicateLabels(
        boxActNames.length > 0
          ? boxActNames
          : PROTHESE_PARTIELLE_ALL_ACTS.map((a) => a.name)
      );
    }
    if (input.isBridgeContext) {
      return deduplicateLabels(
        boxActNames.length > 0
          ? boxActNames
          : BRIDGE_ALL_ACTS.map((a) => a.name)
      );
    }
    if (input.isImplantOnlyContext) {
      return deduplicateLabels(
        boxActNames.length > 0
          ? boxActNames
          : IMPLANT_ALL_ACTS.map((a) => a.name)
      );
    }
    return deduplicateLabels([
      ...boxActNames,
      ...PROTHESE_GENERAL_FOLLOWUP_OPTIONS,
    ]);
  }

  const activeCategory = resolveActiveSpecialtyCategory(input);

  if (activeCategory === "Parodontologie") {
    return deduplicateLabels([
      ...boxActNames,
      ...PARODONTOLOGIE_FOLLOWUP_OPTIONS,
    ]);
  }

  if (activeCategory === "Esthétique") {
    if (input.activeEsthetiqueSubType) {
      if (boxActNames.length > 0) {
        return deduplicateLabels(boxActNames);
      }
      const subOptions =
        ESTHETIQUE_SUBTYPE_FOLLOWUP_OPTIONS[input.activeEsthetiqueSubType];
      if (subOptions) {
        return deduplicateLabels(subOptions);
      }
    }
    return deduplicateLabels([
      ...boxActNames,
      ...ESTHETIQUE_FOLLOWUP_OPTIONS,
    ]);
  }

  if (activeCategory === "Orthodontie") {
    return deduplicateLabels([
      ...boxActNames,
      ...ORTHODONTIE_FOLLOWUP_OPTIONS,
    ]);
  }

  if (activeCategory === "Couronne") {
    return deduplicateLabels([
      ...boxActNames,
      ...COURONNE_FOLLOWUP_OPTIONS,
    ]);
  }

  if (activeCategory === "Chirurgie") {
    return deduplicateLabels([
      ...CHIRURGIE_FOLLOWUP_OPTIONS,
      ...boxActNames,
    ]);
  }

  if (activeCategory === "Autre acte général") {
    return deduplicateLabels(GENERAL_ACT_FOLLOWUP_OPTIONS);
  }

  if (
    activeCategory === "Visite et urgence" ||
    activeCategory === "Visite" ||
    activeCategory === "Urgence"
  ) {
    return deduplicateLabels([
      ...VISITE_URGENCE_FOLLOWUP_OPTIONS,
      ...boxActNames,
    ]);
  }

  return deduplicateLabels([
    ...(input.soinActNames || []),
    ...SOIN_FOLLOWUP_DEFAULTS,
  ]);
}

export function resolveProchainRdvPlaceholder(
  input: ProchainRdvContextInput
): string {
  if (isProtheseProchainRdvContext(input)) {
    if (input.isProtheseTotaleContext) {
      return "Ex : Empreinte secondaire (PEI), essayage cire...";
    }
    if (input.isProthesePartielleContext) {
      return "Ex : Essayage châssis, pose et livraison...";
    }
    if (input.isBridgeContext) {
      return "Ex : Essayage armature, scellement définitif...";
    }
    if (input.isImplantOnlyContext) {
      return "Ex : Vis de cicatrisation, empreinte sur implant...";
    }
    return "Ex : Empreinte, essayage, pose de prothèse...";
  }

  const activeCategory = resolveActiveSpecialtyCategory(input);
  if (activeCategory === "Parodontologie") {
    return "Ex : Surfaçage radiculaire, maintenance parodontale...";
  }
  if (activeCategory === "Esthétique") {
    if (input.activeEsthetiqueSubType === "Facette") {
      return "Ex : Essayage facette, collage facette...";
    }
    if (input.activeEsthetiqueSubType === "Blanchiment") {
      return "Ex : 2ème séance, remise gouttières...";
    }
    if (input.activeEsthetiqueSubType === "Composite esthétique") {
      return "Ex : Stratification, polissage esthétique...";
    }
    if (input.activeEsthetiqueSubType === "Bijou dentaire") {
      return "Ex : Contrôle tenue, recollage bijou dentaire...";
    }
    if (input.activeEsthetiqueSubType === "Gingivoplastie") {
      return "Ex : Contrôle cicatrisation gingivale...";
    }
    return "Ex : Essayage, collage, contrôle esthétique...";
  }
  if (activeCategory === "Orthodontie") {
    return "Ex : Activation / Contrôle ODF, contention...";
  }
  if (activeCategory === "Couronne") {
    return "Ex : Essayage chape, scellement définitif...";
  }
  if (activeCategory === "Chirurgie") {
    return "Ex : Dépose de sutures, contrôle post-opératoire...";
  }
  if (activeCategory === "Autre acte général") {
    return "Ex : Contrôle, suivi clinique...";
  }
  if (
    activeCategory === "Visite et urgence" ||
    activeCategory === "Visite" ||
    activeCategory === "Urgence"
  ) {
    return "Ex : Contrôle, soins dentaires...";
  }

  return "Ex : Obturation définitive, contrôle...";
}
