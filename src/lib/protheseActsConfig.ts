import {
  IMPLANT_CHIRURGIE_ACTS,
  IMPLANT_COURONNE_ACTS,
} from "./implantActs";
import {
  BRIDGE_FOLLOWUP_ACTS,
  BRIDGE_MAIN_ACTS,
  PROTHESE_PARTIELLE_FOLLOWUP_ACTS,
  PROTHESE_PARTIELLE_MAIN_ACTS,
  PROTHESE_TOTALE_FOLLOWUP_STEPS,
  PROTHESE_TOTALE_MAIN_STEPS,
} from "./protheseSubTypeActs";

export type ProtheseSubTypeKey =
  | "Prothèse totale"
  | "Prothèse partielle"
  | "Bridge"
  | "Implant";

export type ProtheseActGroup = "main" | "followup";

export interface ProtheseCustomActItem {
  name: string;
  category: "Prothèse";
  defaultPrice: number;
  prices: number[];
  group: ProtheseActGroup;
}

export type ProtheseSubTypeActsMap = Record<
  ProtheseSubTypeKey,
  ProtheseCustomActItem[]
>;

export const PROTHESE_SUBTYPE_KEYS: ProtheseSubTypeKey[] = [
  "Prothèse totale",
  "Prothèse partielle",
  "Bridge",
  "Implant",
];

export const CUSTOM_PROTHESE_ACTS_STORAGE_KEY = "customProtheseSubTypeActs_v1";
export const PROTHESE_ACTS_UPDATED_EVENT = "prothese-acts-updated";

export const PROTHESE_SUBTYPE_SECTIONS_META: Record<
  ProtheseSubTypeKey,
  {
    mainTitle: string;
    followupTitle: string;
    mainToggleLabel: string;
    followupToggleLabel: string;
  }
> = {
  "Prothèse totale": {
    mainTitle: "Étapes — Prothèse totale",
    followupTitle: "Suivi et retouches",
    mainToggleLabel: "Étape",
    followupToggleLabel: "Suivi",
  },
  "Prothèse partielle": {
    mainTitle: "Prothèse partielle (PAP)",
    followupTitle: "Suivi & Réparations (PAP)",
    mainToggleLabel: "PAP",
    followupToggleLabel: "Suivi",
  },
  Bridge: {
    mainTitle: "Bridge — Prothèse fixée",
    followupTitle: "Piliers & Suivi (Bridge)",
    mainToggleLabel: "Bridge",
    followupToggleLabel: "Suivi",
  },
  Implant: {
    mainTitle: "Implant",
    followupTitle: "Couronne sur implant",
    mainToggleLabel: "Implant",
    followupToggleLabel: "Couronne",
  },
};

export function buildDefaultProtheseActsForSubType(
  subType: ProtheseSubTypeKey
): ProtheseCustomActItem[] {
  if (subType === "Prothèse totale") {
    return [
      ...PROTHESE_TOTALE_MAIN_STEPS.map((a) => ({
        ...a,
        prices: [...a.prices],
        group: "main" as const,
      })),
      ...PROTHESE_TOTALE_FOLLOWUP_STEPS.map((a) => ({
        ...a,
        prices: [...a.prices],
        group: "followup" as const,
      })),
    ];
  }
  if (subType === "Prothèse partielle") {
    return [
      ...PROTHESE_PARTIELLE_MAIN_ACTS.map((a) => ({
        ...a,
        prices: [...a.prices],
        group: "main" as const,
      })),
      ...PROTHESE_PARTIELLE_FOLLOWUP_ACTS.map((a) => ({
        ...a,
        prices: [...a.prices],
        group: "followup" as const,
      })),
    ];
  }
  if (subType === "Bridge") {
    return [
      ...BRIDGE_MAIN_ACTS.map((a) => ({
        ...a,
        prices: [...a.prices],
        group: "main" as const,
      })),
      ...BRIDGE_FOLLOWUP_ACTS.map((a) => ({
        ...a,
        prices: [...a.prices],
        group: "followup" as const,
      })),
    ];
  }
  return [
    ...IMPLANT_CHIRURGIE_ACTS.map((a) => ({
      ...a,
      prices: [...a.prices],
      group: "main" as const,
    })),
    ...IMPLANT_COURONNE_ACTS.map((a) => ({
      ...a,
      prices: [...a.prices],
      group: "followup" as const,
    })),
  ];
}

export function buildDefaultProtheseSubTypeActsMap(): ProtheseSubTypeActsMap {
  return {
    "Prothèse totale": buildDefaultProtheseActsForSubType("Prothèse totale"),
    "Prothèse partielle": buildDefaultProtheseActsForSubType("Prothèse partielle"),
    Bridge: buildDefaultProtheseActsForSubType("Bridge"),
    Implant: buildDefaultProtheseActsForSubType("Implant"),
  };
}

function sanitizeActList(
  rawList: unknown,
  fallback: ProtheseCustomActItem[]
): ProtheseCustomActItem[] {
  if (!Array.isArray(rawList)) {
    return fallback.map((a) => ({ ...a, prices: [...a.prices] }));
  }
  const cleaned: ProtheseCustomActItem[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const name = typeof (item as any).name === "string" ? (item as any).name.trim() : "";
    if (!name) continue;
    const rawPrices = Array.isArray((item as any).prices)
      ? (item as any).prices
          .map((p: unknown) => Number(p))
          .filter((n: number) => typeof n === "number" && Number.isFinite(n) && n >= 0)
      : [];
    const prices = rawPrices.length > 0 ? Array.from(new Set<number>(rawPrices)) : [0];
    const firstPos = prices.find((p) => p > 0);
    const group: ProtheseActGroup =
      (item as any).group === "followup" ? "followup" : "main";
    cleaned.push({
      name,
      category: "Prothèse",
      prices,
      defaultPrice: firstPos ?? prices[0] ?? 0,
      group,
    });
  }
  return cleaned;
}

export function loadProtheseSubTypeActsMap(
  serverMap?: Partial<Record<ProtheseSubTypeKey, unknown>> | null
): ProtheseSubTypeActsMap {
  const defaults = buildDefaultProtheseSubTypeActsMap();
  let localParsed: Partial<Record<ProtheseSubTypeKey, unknown>> | null = null;
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(CUSTOM_PROTHESE_ACTS_STORAGE_KEY);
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
    "Prothèse totale": sanitizeActList(
      source["Prothèse totale"],
      defaults["Prothèse totale"]
    ),
    "Prothèse partielle": sanitizeActList(
      source["Prothèse partielle"],
      defaults["Prothèse partielle"]
    ),
    Bridge: sanitizeActList(source.Bridge, defaults.Bridge),
    Implant: sanitizeActList(source.Implant, defaults.Implant),
  };
}

export function saveProtheseSubTypeActsMap(
  nextMap: ProtheseSubTypeActsMap
): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(
        CUSTOM_PROTHESE_ACTS_STORAGE_KEY,
        JSON.stringify(nextMap)
      );
    }
  } catch {}
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(PROTHESE_ACTS_UPDATED_EVENT));
    }
  } catch {}
}
