export interface ResolvePriceOnActSelectionInput {
  hasManuallyEditedPrice: boolean;
  currentPrice: number | "";
  nextNamesCount: number;
  autoResolvedPrice: number | "";
  isSameAsInitialAct: boolean;
}

export interface ResolvePriceOnActSelectionResult {
  shouldUpdatePrice: boolean;
  nextPrice: number | "";
}

/**
 * Determines whether selecting, switching, or deselecting an act should update
 * the "Prix à payer" field. When the practitioner already typed or picked a price
 * manually (e.g., before choosing an act), that manual price is preserved.
 */
export function resolvePriceOnActSelection(
  input: ResolvePriceOnActSelectionInput
): ResolvePriceOnActSelectionResult {
  const {
    hasManuallyEditedPrice,
    currentPrice,
    nextNamesCount,
    autoResolvedPrice,
    isSameAsInitialAct,
  } = input;

  if (hasManuallyEditedPrice) {
    return { shouldUpdatePrice: false, nextPrice: currentPrice };
  }

  if (nextNamesCount === 0) {
    return { shouldUpdatePrice: true, nextPrice: "" };
  }

  if (nextNamesCount === 1) {
    if (!isSameAsInitialAct || currentPrice === "" || currentPrice === 0) {
      return { shouldUpdatePrice: true, nextPrice: autoResolvedPrice };
    }
    return { shouldUpdatePrice: false, nextPrice: currentPrice };
  }

  if (typeof autoResolvedPrice === "number") {
    return { shouldUpdatePrice: true, nextPrice: autoResolvedPrice };
  }

  return { shouldUpdatePrice: false, nextPrice: currentPrice };
}
