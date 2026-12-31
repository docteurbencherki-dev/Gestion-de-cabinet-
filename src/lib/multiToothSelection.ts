export interface MultiToothSelectableInput {
  isTotalProtheseArch: boolean;
  isImplantTooth: boolean;
  isAbsent: boolean;
}

export interface MultiToothStackSaveResult {
  savedTeeth: string[];
  nextUnsavedTooth: string | null;
  allSaved: boolean;
}

export interface MultiToothStackDismissResult {
  teeth: string[];
  savedTeeth: string[];
  shouldClose: boolean;
}

export function canSelectToothInMultiMode({
  isTotalProtheseArch,
  isImplantTooth,
  isAbsent,
}: MultiToothSelectableInput): boolean {
  return !isTotalProtheseArch && !isImplantTooth && !isAbsent;
}

/**
 * Toggles a tooth number in the selection list while preserving click order
 * and deduplicating entries.
 */
export function toggleMultiSelectedTooth(
  selected: string[],
  rawToothNum: string
): string[] {
  const toothNum = rawToothNum.trim();
  if (!toothNum) return [...selected];
  const exists = selected.includes(toothNum);
  if (exists) {
    return selected.filter((t) => t !== toothNum);
  }
  return [...selected, toothNum];
}

/**
 * Marks a tooth as saved in the stacked multi-tooth session and determines the
 * next unsaved tooth to scroll to (preferring the next tooth below, then wrapping).
 */
export function resolveMultiToothStackAfterSave(
  teeth: string[],
  savedTeeth: string[],
  savedTooth: string
): MultiToothStackSaveResult {
  const normalized = savedTooth.trim();
  const nextSaved =
    normalized && teeth.includes(normalized) && !savedTeeth.includes(normalized)
      ? [...savedTeeth, normalized]
      : [...savedTeeth];

  if (teeth.length === 0) {
    return { savedTeeth: nextSaved, nextUnsavedTooth: null, allSaved: true };
  }

  const savedSet = new Set(nextSaved);
  const startIdx = teeth.indexOf(normalized);

  if (startIdx >= 0) {
    for (let i = startIdx + 1; i < teeth.length; i += 1) {
      if (!savedSet.has(teeth[i])) {
        return {
          savedTeeth: nextSaved,
          nextUnsavedTooth: teeth[i],
          allSaved: false,
        };
      }
    }
  }

  const firstUnsaved = teeth.find((t) => !savedSet.has(t)) ?? null;
  return {
    savedTeeth: nextSaved,
    nextUnsavedTooth: firstUnsaved,
    allSaved: firstUnsaved === null,
  };
}

/**
 * Removes a dismissed tooth from the stacked multi-tooth session.
 * Signals closing the overlay once no unsaved teeth remain.
 */
export function resolveMultiToothStackAfterDismiss(
  teeth: string[],
  savedTeeth: string[],
  dismissedTooth: string
): MultiToothStackDismissResult {
  const normalized = dismissedTooth.trim();
  const nextTeeth = teeth.filter((t) => t !== normalized);
  const nextSaved = savedTeeth.filter((t) => t !== normalized);
  const savedSet = new Set(nextSaved);
  const hasUnsavedRemaining = nextTeeth.some((t) => !savedSet.has(t));

  return {
    teeth: nextTeeth,
    savedTeeth: nextSaved,
    shouldClose: nextTeeth.length === 0 || !hasUnsavedRemaining,
  };
}

export function formatMultiToothCountLabel(count: number): string {
  const safeCount = Math.max(0, Math.floor(count));
  return `${safeCount} dent${safeCount > 1 ? "s" : ""}`;
}
