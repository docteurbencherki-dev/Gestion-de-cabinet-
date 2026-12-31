import test from "node:test";
import assert from "node:assert/strict";
import {
  ESTHETIQUE_SUBTYPE_KEYS,
  buildDefaultEsthetiqueSubTypeActsMap,
  loadEsthetiqueSubTypeActsMap,
} from "./esthetiqueActsConfig";

test("buildDefaultEsthetiqueSubTypeActsMap populates all 5 Esthétique sub-types", () => {
  const map = buildDefaultEsthetiqueSubTypeActsMap();
  assert.deepEqual(Object.keys(map), [...ESTHETIQUE_SUBTYPE_KEYS]);
  for (const key of ESTHETIQUE_SUBTYPE_KEYS) {
    assert.ok(map[key].length >= 4, `Expected acts for ${key}`);
    for (const act of map[key]) {
      assert.equal(act.category, "Esthétique");
      assert.ok(act.prices.length >= 1);
    }
  }
});

test("loadEsthetiqueSubTypeActsMap merges customized acts cleanly", () => {
  const hydrated = loadEsthetiqueSubTypeActsMap({
    Facette: [
      {
        name: "Facette Lumineers",
        category: "Esthétique",
        prices: [35000, 40000],
        defaultPrice: 35000,
      },
    ],
    Blanchiment: [
      {
        name: "Blanchiment laser",
        category: "Esthétique",
        prices: [25000],
        defaultPrice: 25000,
      },
    ],
  });

  assert.equal(hydrated.Facette.length, 1);
  assert.equal(hydrated.Facette[0].name, "Facette Lumineers");
  assert.deepEqual(hydrated.Facette[0].prices, [35000, 40000]);
  assert.equal(hydrated.Blanchiment[0].name, "Blanchiment laser");
  assert.ok(hydrated["Composite esthétique"].length >= 5);
  assert.ok(hydrated["Bijou dentaire"].length >= 4);
  assert.ok(hydrated.Gingivoplastie.length >= 4);
});
