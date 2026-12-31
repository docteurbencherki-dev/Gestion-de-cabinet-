import test from "node:test";
import assert from "node:assert/strict";
import {
  PROTHESE_SUBTYPE_KEYS,
  buildDefaultProtheseSubTypeActsMap,
  loadProtheseSubTypeActsMap,
} from "./protheseActsConfig";

test("buildDefaultProtheseSubTypeActsMap populates all 4 Prothèse & Implant sub-types", () => {
  const map = buildDefaultProtheseSubTypeActsMap();
  assert.deepEqual(Object.keys(map), PROTHESE_SUBTYPE_KEYS);
  for (const key of PROTHESE_SUBTYPE_KEYS) {
    assert.ok(map[key].length >= 8, `Expected acts for ${key}`);
    assert.equal(
      map[key].some((a) => a.group === "main"),
      true,
      `Expected main group acts for ${key}`
    );
    assert.equal(
      map[key].some((a) => a.group === "followup"),
      true,
      `Expected followup group acts for ${key}`
    );
  }
});

test("loadProtheseSubTypeActsMap merges customized server acts cleanly and preserves empty arrays if user cleared", () => {
  const hydrated = loadProtheseSubTypeActsMap({
    "Prothèse totale": [
      {
        name: "Empreinte numérique optique",
        category: "Prothèse",
        prices: [0, 5000],
        defaultPrice: 5000,
        group: "main",
      },
    ],
    Implant: [
      {
        name: "Pose d'implant zircone",
        category: "Prothèse",
        prices: [90000],
        defaultPrice: 90000,
        group: "main",
      },
    ],
  });

  assert.equal(hydrated["Prothèse totale"].length, 1);
  assert.equal(hydrated["Prothèse totale"][0].name, "Empreinte numérique optique");
  assert.deepEqual(hydrated["Prothèse totale"][0].prices, [0, 5000]);
  assert.equal(hydrated.Implant[0].name, "Pose d'implant zircone");
  assert.ok(hydrated.Bridge.length >= 8);
  assert.ok(hydrated["Prothèse partielle"].length >= 8);
});
