export const ESTHETIQUE_SUBTYPE_KEYS = [
  "Facette",
  "Blanchiment",
  "Composite esthétique",
  "Bijou dentaire",
  "Gingivoplastie",
] as const;

export type EsthetiqueSubTypeKey = (typeof ESTHETIQUE_SUBTYPE_KEYS)[number];

export interface EsthetiqueCustomActItem {
  name: string;
  category: "Esthétique";
  defaultPrice: number;
  prices: number[];
}

export type EsthetiqueSubTypeActsMap = Record<
  EsthetiqueSubTypeKey,
  EsthetiqueCustomActItem[]
>;

export const CUSTOM_ESTHETIQUE_ACTS_STORAGE_KEY =
  "customEsthetiqueSubTypeActs_v1";
export const ESTHETIQUE_ACTS_UPDATED_EVENT = "esthetique-acts-updated";

export const ESTHETIQUE_SUBTYPE_ACTS: EsthetiqueSubTypeActsMap = {
  Facette: [
    {
      name: "Étude du sourire / Wax-up & Mock-up",
      category: "Esthétique",
      defaultPrice: 5000,
      prices: [0, 3000, 5000, 8000],
    },
    {
      name: "Préparation et prise d'empreinte facette",
      category: "Esthétique",
      defaultPrice: 0,
      prices: [0, 5000, 10000, 15000],
    },
    {
      name: "Facette provisoire",
      category: "Esthétique",
      defaultPrice: 3000,
      prices: [0, 2000, 3000, 5000],
    },
    {
      name: "Essayage facette",
      category: "Esthétique",
      defaultPrice: 0,
      prices: [0, 2000, 5000],
    },
    {
      name: "Collage facette céramique",
      category: "Esthétique",
      defaultPrice: 30000,
      prices: [25000, 30000, 35000],
    },
    {
      name: "Collage facette E-max",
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
      name: "Contrôle & polissage facette",
      category: "Esthétique",
      defaultPrice: 0,
      prices: [0, 2000, 3000],
    },
  ],
  Blanchiment: [
    {
      name: "Blanchiment au fauteuil (1ère séance)",
      category: "Esthétique",
      defaultPrice: 20000,
      prices: [15000, 20000, 25000],
    },
    {
      name: "Blanchiment au fauteuil (2ème séance)",
      category: "Esthétique",
      defaultPrice: 15000,
      prices: [0, 10000, 15000, 20000],
    },
    {
      name: "Prise d'empreinte gouttières",
      category: "Esthétique",
      defaultPrice: 5000,
      prices: [0, 3000, 5000, 8000],
    },
    {
      name: "Remise gouttières & gel (ambulatoire)",
      category: "Esthétique",
      defaultPrice: 18000,
      prices: [12000, 15000, 18000, 22000],
    },
    {
      name: "Blanchiment interne (dent dévitalisée)",
      category: "Esthétique",
      defaultPrice: 8000,
      prices: [5000, 8000, 10000],
    },
    {
      name: "Retouche éclaircissement",
      category: "Esthétique",
      defaultPrice: 8000,
      prices: [5000, 8000, 12000],
    },
    {
      name: "Polissage & désensibilisation",
      category: "Esthétique",
      defaultPrice: 3000,
      prices: [0, 2000, 3000, 4000],
    },
  ],
  "Composite esthétique": [
    {
      name: "Restauration esthétique antérieure",
      category: "Esthétique",
      defaultPrice: 6000,
      prices: [4000, 5000, 6000, 8000],
    },
    {
      name: "Fermeture de diastème",
      category: "Esthétique",
      defaultPrice: 8000,
      prices: [6000, 8000, 10000],
    },
    {
      name: "Stratification composite esthétique",
      category: "Esthétique",
      defaultPrice: 8000,
      prices: [6000, 8000, 10000, 12000],
    },
    {
      name: "Remodelage amélaire / coronoplastie",
      category: "Esthétique",
      defaultPrice: 4000,
      prices: [3000, 4000, 5000],
    },
    {
      name: "Micro-abrasion de l'émail",
      category: "Esthétique",
      defaultPrice: 6000,
      prices: [4000, 6000, 8000],
    },
    {
      name: "Infiltration résineuse (ICON)",
      category: "Esthétique",
      defaultPrice: 10000,
      prices: [8000, 10000, 12000],
    },
    {
      name: "Polissage esthétique",
      category: "Esthétique",
      defaultPrice: 2000,
      prices: [0, 2000, 3000],
    },
  ],
  "Bijou dentaire": [
    {
      name: "Pose de bijou dentaire (strass)",
      category: "Esthétique",
      defaultPrice: 4000,
      prices: [3000, 4000, 5000],
    },
    {
      name: "Pose de cristal / diamant dentaire",
      category: "Esthétique",
      defaultPrice: 6000,
      prices: [5000, 6000, 8000],
    },
    {
      name: "Recollage de bijou dentaire",
      category: "Esthétique",
      defaultPrice: 2000,
      prices: [1000, 2000, 3000],
    },
    {
      name: "Dépose de bijou dentaire & polissage",
      category: "Esthétique",
      defaultPrice: 2000,
      prices: [1500, 2000, 3000],
    },
  ],
  Gingivoplastie: [
    {
      name: "Gingivoplastie esthétique",
      category: "Esthétique",
      defaultPrice: 12000,
      prices: [8000, 10000, 12000, 15000],
    },
    {
      name: "Correction du sourire gingival",
      category: "Esthétique",
      defaultPrice: 15000,
      prices: [12000, 15000, 20000],
    },
    {
      name: "Dépigmentation gingivale",
      category: "Esthétique",
      defaultPrice: 15000,
      prices: [10000, 15000, 20000],
    },
    {
      name: "Élongation coronaire esthétique",
      category: "Esthétique",
      defaultPrice: 15000,
      prices: [10000, 15000, 20000],
    },
    {
      name: "Contrôle cicatrisation gingivale",
      category: "Esthétique",
      defaultPrice: 0,
      prices: [0, 1500, 2000],
    },
  ],
};

export function buildDefaultEsthetiqueActsForSubType(
  subType: EsthetiqueSubTypeKey
): EsthetiqueCustomActItem[] {
  return (ESTHETIQUE_SUBTYPE_ACTS[subType] || []).map((a) => ({
    ...a,
    prices: [...a.prices],
  }));
}

export function buildDefaultEsthetiqueSubTypeActsMap(): EsthetiqueSubTypeActsMap {
  return {
    Facette: buildDefaultEsthetiqueActsForSubType("Facette"),
    Blanchiment: buildDefaultEsthetiqueActsForSubType("Blanchiment"),
    "Composite esthétique": buildDefaultEsthetiqueActsForSubType(
      "Composite esthétique"
    ),
    "Bijou dentaire": buildDefaultEsthetiqueActsForSubType("Bijou dentaire"),
    Gingivoplastie: buildDefaultEsthetiqueActsForSubType("Gingivoplastie"),
  };
}

function sanitizeActList(
  rawList: unknown,
  fallback: EsthetiqueCustomActItem[]
): EsthetiqueCustomActItem[] {
  if (!Array.isArray(rawList)) {
    return fallback.map((a) => ({ ...a, prices: [...a.prices] }));
  }
  const cleaned: EsthetiqueCustomActItem[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const name =
      typeof (item as any).name === "string" ? (item as any).name.trim() : "";
    if (!name) continue;
    const rawPrices = Array.isArray((item as any).prices)
      ? (item as any).prices
          .map((p: unknown) => Number(p))
          .filter(
            (n: number) => typeof n === "number" && Number.isFinite(n) && n >= 0
          )
      : [];
    const prices =
      rawPrices.length > 0 ? Array.from(new Set<number>(rawPrices)) : [0];
    const firstPos = prices.find((p) => p > 0);
    cleaned.push({
      name,
      category: "Esthétique",
      prices,
      defaultPrice: firstPos ?? prices[0] ?? 0,
    });
  }
  return cleaned;
}

export function loadEsthetiqueSubTypeActsMap(
  serverMap?: Partial<Record<EsthetiqueSubTypeKey, unknown>> | null
): EsthetiqueSubTypeActsMap {
  const defaults = buildDefaultEsthetiqueSubTypeActsMap();
  let localParsed: Partial<Record<EsthetiqueSubTypeKey, unknown>> | null = null;
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(CUSTOM_ESTHETIQUE_ACTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          localParsed = parsed;
        }
      }
    }
  } catch {
    localParsed = null;
  }

  const source =
    serverMap && typeof serverMap === "object" && Object.keys(serverMap).length > 0
      ? { ...(localParsed || {}), ...serverMap }
      : localParsed;

  if (!source) return defaults;

  return {
    Facette: sanitizeActList(source.Facette, defaults.Facette),
    Blanchiment: sanitizeActList(source.Blanchiment, defaults.Blanchiment),
    "Composite esthétique": sanitizeActList(
      source["Composite esthétique"],
      defaults["Composite esthétique"]
    ),
    "Bijou dentaire": sanitizeActList(
      source["Bijou dentaire"],
      defaults["Bijou dentaire"]
    ),
    Gingivoplastie: sanitizeActList(
      source.Gingivoplastie,
      defaults.Gingivoplastie
    ),
  };
}

export function saveEsthetiqueSubTypeActsMap(
  nextMap: EsthetiqueSubTypeActsMap
): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(
        CUSTOM_ESTHETIQUE_ACTS_STORAGE_KEY,
        JSON.stringify(nextMap)
      );
    }
  } catch {}
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(ESTHETIQUE_ACTS_UPDATED_EVENT));
    }
  } catch {}
}
