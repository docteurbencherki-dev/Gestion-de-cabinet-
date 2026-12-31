export type OdontogramDetailMode = "arch" | "single_tooth" | "all_teeth";

export interface OdontogramDetailState {
  selectedTooth: string | null;
  showAllDetails: boolean;
  restoredOdontogramTooth: string | null;
  restoredOdontogramToothSeq: number;
  lastAppliedInitialKey: string | null;
}

export function getOdontogramDetailMode(
  state: Pick<OdontogramDetailState, "selectedTooth" | "showAllDetails">
): OdontogramDetailMode {
  if (state.selectedTooth) return "single_tooth";
  if (state.showAllDetails) return "all_teeth";
  return "arch";
}

export function buildInitialToothRequestKey(
  initialSelectedTooth: string | null | undefined,
  initialSelectedToothSeq: number | undefined
): string | null {
  if (!initialSelectedTooth) return null;
  return `${initialSelectedTooth}::${initialSelectedToothSeq ?? 0}`;
}

export function applyInitialToothSelection(
  state: OdontogramDetailState,
  initialSelectedTooth: string | null | undefined,
  initialSelectedToothSeq: number | undefined
): OdontogramDetailState {
  const nextKey = buildInitialToothRequestKey(
    initialSelectedTooth,
    initialSelectedToothSeq
  );
  if (!nextKey || !initialSelectedTooth) {
    if (state.lastAppliedInitialKey === null) return state;
    return { ...state, lastAppliedInitialKey: null };
  }
  if (state.lastAppliedInitialKey === nextKey) {
    return state;
  }
  return {
    ...state,
    selectedTooth: initialSelectedTooth,
    showAllDetails: false,
    lastAppliedInitialKey: nextKey,
  };
}

export function switchToAllTeethDetails(
  state: OdontogramDetailState
): OdontogramDetailState {
  return {
    ...state,
    selectedTooth: null,
    showAllDetails: true,
    restoredOdontogramTooth: null,
  };
}

export function closeOdontogramDetails(
  state: OdontogramDetailState
): OdontogramDetailState {
  return {
    ...state,
    selectedTooth: null,
    showAllDetails: false,
  };
}

export function recordToothTreatmentSelection(
  state: OdontogramDetailState,
  treatedTeeth: string[]
): OdontogramDetailState {
  if (treatedTeeth.length === 0) return state;
  if (state.selectedTooth && treatedTeeth.includes(state.selectedTooth)) {
    return { ...state, showAllDetails: false };
  }
  if (state.showAllDetails) {
    return {
      ...state,
      selectedTooth: null,
      showAllDetails: true,
      restoredOdontogramTooth: null,
    };
  }
  const nextSeq = state.restoredOdontogramToothSeq + 1;
  return applyInitialToothSelection(
    {
      ...state,
      showAllDetails: false,
      restoredOdontogramTooth: treatedTeeth[0],
      restoredOdontogramToothSeq: nextSeq,
    },
    treatedTeeth[0],
    nextSeq
  );
}
