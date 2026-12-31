export type ProtheseCircleKey =
  | "Prothèse totale"
  | "Prothèse partielle"
  | "Bridge"
  | "Implant";

export const PROTHESE_CIRCLE_ORDER: readonly ProtheseCircleKey[] = [
  "Prothèse totale",
  "Prothèse partielle",
  "Bridge",
  "Implant",
];

export function getVisibleProtheseCircles(
  presentTabs: readonly ProtheseCircleKey[],
  openedTabs: readonly ProtheseCircleKey[]
): ProtheseCircleKey[] {
  const activeSet = new Set<ProtheseCircleKey>([...presentTabs, ...openedTabs]);
  return PROTHESE_CIRCLE_ORDER.filter((key) => activeSet.has(key));
}

export function getAvailableProtheseAddOptions(
  visibleCircles: readonly ProtheseCircleKey[]
): ProtheseCircleKey[] {
  const visibleSet = new Set<ProtheseCircleKey>(visibleCircles);
  return PROTHESE_CIRCLE_ORDER.filter((key) => !visibleSet.has(key));
}

export function shouldShowProtheseAddCircle(
  visibleCircles: readonly ProtheseCircleKey[]
): boolean {
  return getAvailableProtheseAddOptions(visibleCircles).length > 0;
}

export function resolveInitialProtheseTab(
  initialProtheseTab?: string | null
): ProtheseCircleKey {
  if (
    initialProtheseTab &&
    (PROTHESE_CIRCLE_ORDER as readonly string[]).includes(initialProtheseTab)
  ) {
    return initialProtheseTab as ProtheseCircleKey;
  }
  return "Prothèse totale";
}

