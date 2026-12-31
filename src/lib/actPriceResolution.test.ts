import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolvePriceOnActSelection } from "./actPriceResolution.ts";

describe("resolvePriceOnActSelection", () => {
  it("preserves manually typed price when selecting a single act with no fixed price", () => {
    const result = resolvePriceOnActSelection({
      hasManuallyEditedPrice: true,
      currentPrice: 15000,
      nextNamesCount: 1,
      autoResolvedPrice: "",
      isSameAsInitialAct: false,
    });
    assert.deepEqual(result, { shouldUpdatePrice: false, nextPrice: 15000 });
  });

  it("preserves manually typed price when selecting a single act with a fixed default price", () => {
    const result = resolvePriceOnActSelection({
      hasManuallyEditedPrice: true,
      currentPrice: 8500,
      nextNamesCount: 1,
      autoResolvedPrice: 4000,
      isSameAsInitialAct: false,
    });
    assert.deepEqual(result, { shouldUpdatePrice: false, nextPrice: 8500 });
  });

  it("preserves manually typed price when deselecting all acts", () => {
    const result = resolvePriceOnActSelection({
      hasManuallyEditedPrice: true,
      currentPrice: 12000,
      nextNamesCount: 0,
      autoResolvedPrice: "",
      isSameAsInitialAct: false,
    });
    assert.deepEqual(result, { shouldUpdatePrice: false, nextPrice: 12000 });
  });

  it("auto-fills single act price when price was not manually edited", () => {
    const result = resolvePriceOnActSelection({
      hasManuallyEditedPrice: false,
      currentPrice: "",
      nextNamesCount: 1,
      autoResolvedPrice: 3500,
      isSameAsInitialAct: false,
    });
    assert.deepEqual(result, { shouldUpdatePrice: true, nextPrice: 3500 });
  });

  it("clears auto-filled price when deselecting all acts and price was not manually edited", () => {
    const result = resolvePriceOnActSelection({
      hasManuallyEditedPrice: false,
      currentPrice: 3500,
      nextNamesCount: 0,
      autoResolvedPrice: "",
      isSameAsInitialAct: false,
    });
    assert.deepEqual(result, { shouldUpdatePrice: true, nextPrice: "" });
  });

  it("combines price for 2 acts only when price was not manually edited", () => {
    const auto = resolvePriceOnActSelection({
      hasManuallyEditedPrice: false,
      currentPrice: 2000,
      nextNamesCount: 2,
      autoResolvedPrice: 5000,
      isSameAsInitialAct: false,
    });
    assert.deepEqual(auto, { shouldUpdatePrice: true, nextPrice: 5000 });

    const manual = resolvePriceOnActSelection({
      hasManuallyEditedPrice: true,
      currentPrice: 4500,
      nextNamesCount: 2,
      autoResolvedPrice: 5000,
      isSameAsInitialAct: false,
    });
    assert.deepEqual(manual, { shouldUpdatePrice: false, nextPrice: 4500 });
  });
});
