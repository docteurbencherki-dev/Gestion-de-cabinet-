import test from "node:test";
import assert from "node:assert/strict";
import {
  getAvailableProtheseAddOptions,
  getVisibleProtheseCircles,
  resolveInitialProtheseTab,
  shouldShowProtheseAddCircle,
} from "./protheseCirclesState";

test("empty patient shows no category circles and all 4 options in + Ajouter", () => {
  const visible = getVisibleProtheseCircles([], []);
  assert.deepEqual(visible, []);
  assert.equal(shouldShowProtheseAddCircle(visible), true);
  assert.deepEqual(getAvailableProtheseAddOptions(visible), [
    "Prothèse totale",
    "Prothèse partielle",
    "Bridge",
    "Implant",
  ]);
});

test("patient with existing Bridge treatment shows Bridge circle and remaining 3 options in + Ajouter", () => {
  const visible = getVisibleProtheseCircles(["Bridge"], []);
  assert.deepEqual(visible, ["Bridge"]);
  assert.equal(shouldShowProtheseAddCircle(visible), true);
  assert.deepEqual(getAvailableProtheseAddOptions(visible), [
    "Prothèse totale",
    "Prothèse partielle",
    "Implant",
  ]);
});

test("adding an option via + Ajouter adds its circle and removes it from the menu", () => {
  const visible = getVisibleProtheseCircles(["Bridge"], ["Prothèse totale"]);
  assert.deepEqual(visible, ["Prothèse totale", "Bridge"]);
  assert.equal(shouldShowProtheseAddCircle(visible), true);
  assert.deepEqual(getAvailableProtheseAddOptions(visible), [
    "Prothèse partielle",
    "Implant",
  ]);
});

test("when all 4 circles are visible, + Ajouter hides automatically", () => {
  const visible = getVisibleProtheseCircles(
    ["Prothèse totale", "Bridge"],
    ["Prothèse partielle", "Implant"]
  );
  assert.deepEqual(visible, [
    "Prothèse totale",
    "Prothèse partielle",
    "Bridge",
    "Implant",
  ]);
  assert.equal(shouldShowProtheseAddCircle(visible), false);
  assert.deepEqual(getAvailableProtheseAddOptions(visible), []);
});

test("resolveInitialProtheseTab defaults to Prothèse totale when unspecified and respects explicit sub-tabs", () => {
  assert.equal(resolveInitialProtheseTab(null), "Prothèse totale");
  assert.equal(resolveInitialProtheseTab(undefined), "Prothèse totale");
  assert.equal(resolveInitialProtheseTab(""), "Prothèse totale");
  assert.equal(resolveInitialProtheseTab("unknown"), "Prothèse totale");
  assert.equal(resolveInitialProtheseTab("Implant"), "Implant");
  assert.equal(resolveInitialProtheseTab("Bridge"), "Bridge");
  assert.equal(resolveInitialProtheseTab("Prothèse partielle"), "Prothèse partielle");
});

