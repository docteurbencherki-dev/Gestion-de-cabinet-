import test from "node:test";
import assert from "node:assert/strict";
import {
  applyExclusiveCrownSelection,
  buildCouronneDisplayEntries,
  extractCustomDefinitiveCrownLabel,
  formatCustomDefinitiveCrownActName,
  isCustomDefinitiveCrownActName,
  isDefinitiveCrownActName,
  isSingleToothCrownActName,
  partitionCouronneActs,
} from "./couronneActsGrouping";
import { DEFAULT_COURONNE_ACTS } from "./quickActsConfig";

test("isDefinitiveCrownActName classifies definitive crown types and excludes provisoire/rescellement/prep/inlay-core", () => {
  assert.equal(isDefinitiveCrownActName("Couronne céramo-métallique"), true);
  assert.equal(isDefinitiveCrownActName("Couronne zircone"), true);
  assert.equal(isDefinitiveCrownActName("Couronne E-max"), true);
  assert.equal(isDefinitiveCrownActName("Couronne tout céramique"), true);

  assert.equal(isDefinitiveCrownActName("Couronne provisoire"), false);
  assert.equal(isDefinitiveCrownActName("Préparation et prise d'empreinte"), false);
  assert.equal(isDefinitiveCrownActName("Inlay-core / Faux moignon"), false);
  assert.equal(isDefinitiveCrownActName("Rescellement de couronne"), false);
});

test("buildCouronneDisplayEntries groups definitive crowns under Pose couronne définitive after Couronne provisoire", () => {
  const entries = buildCouronneDisplayEntries(DEFAULT_COURONNE_ACTS, false);

  assert.deepEqual(
    entries.map((e) => (e.kind === "act" ? e.act.name : e.label)),
    [
      "Préparation et prise d'empreinte",
      "Couronne provisoire",
      "Pose couronne définitive",
      "Inlay-core / Faux moignon",
      "Rescellement de couronne",
    ]
  );

  const groupEntry = entries.find((e) => e.kind === "definitive_group");
  assert.ok(groupEntry && groupEntry.kind === "definitive_group");
  assert.deepEqual(
    groupEntry.acts.map((a) => a.name),
    [
      "Couronne céramo-métallique",
      "Couronne zircone",
      "Couronne E-max",
    ]
  );
});

test("buildCouronneDisplayEntries flattens results during active search", () => {
  const filtered = DEFAULT_COURONNE_ACTS.filter((a) =>
    a.name.toLowerCase().includes("zircone")
  );
  const entries = buildCouronneDisplayEntries(filtered, true);
  assert.deepEqual(
    entries.map((e) => (e.kind === "act" ? e.act.name : e.label)),
    ["Couronne zircone"]
  );
});

test("partitionCouronneActs keeps custom non-crown acts direct and custom definitive crowns inside group", () => {
  const { directActs, definitiveCrownActs } = partitionCouronneActs([
    ...DEFAULT_COURONNE_ACTS,
    {
      name: "Couronne monolithique",
      category: "Couronne",
      defaultPrice: 24000,
      prices: [24000],
    },
  ]);

  assert.equal(
    definitiveCrownActs.some((a) => a.name === "Couronne monolithique"),
    true
  );
  assert.equal(
    directActs.some((a) => a.name === "Couronne provisoire"),
    true
  );
});

test("applyExclusiveCrownSelection allows only one crown per tooth while preserving non-crown prerequisites", () => {
  assert.equal(isSingleToothCrownActName("Couronne provisoire"), true);
  assert.equal(isSingleToothCrownActName("Couronne zircone"), true);
  assert.equal(isSingleToothCrownActName("Préparation et empreinte"), false);
  assert.equal(isSingleToothCrownActName("Inlay-core / Faux moignon"), false);

  assert.deepEqual(
    applyExclusiveCrownSelection(["Couronne céramo-métallique"], "Couronne zircone"),
    ["Couronne zircone"]
  );
  assert.deepEqual(
    applyExclusiveCrownSelection(["Couronne provisoire"], "Couronne E-max"),
    ["Couronne E-max"]
  );
  assert.deepEqual(
    applyExclusiveCrownSelection(["Couronne zircone"], "Couronne provisoire"),
    ["Couronne provisoire"]
  );
  assert.deepEqual(
    applyExclusiveCrownSelection(
      ["Inlay-core / Faux moignon", "Couronne céramo-métallique"],
      "Couronne zircone"
    ),
    ["Inlay-core / Faux moignon", "Couronne zircone"]
  );
  assert.deepEqual(
    applyExclusiveCrownSelection(["Préparation et empreinte"], "Couronne provisoire"),
    ["Préparation et empreinte", "Couronne provisoire"]
  );
});

import {
  applyExclusiveTenonSelection,
  isTenonActName,
} from "./couronneActsGrouping";

test("applyExclusiveTenonSelection prevents selecting tenon fibré and tenon métallique together while preserving other acts", () => {
  assert.equal(isTenonActName("Reconstitution avec tenon fibré"), true);
  assert.equal(isTenonActName("Reconstitution avec tenon métallique"), true);
  assert.equal(isTenonActName("Reconstitution par composite complexe"), false);
  assert.equal(isTenonActName("Obturation canalaire"), false);

  assert.deepEqual(
    applyExclusiveTenonSelection(
      ["Reconstitution avec tenon fibré"],
      "Reconstitution avec tenon métallique"
    ),
    ["Reconstitution avec tenon métallique"]
  );
  assert.deepEqual(
    applyExclusiveTenonSelection(
      ["Reconstitution avec tenon métallique"],
      "Reconstitution avec tenon fibré"
    ),
    ["Reconstitution avec tenon fibré"]
  );
  assert.deepEqual(
    applyExclusiveTenonSelection(
      ["Obturation canalaire", "Reconstitution avec tenon fibré"],
      "Reconstitution avec tenon métallique"
    ),
    ["Obturation canalaire", "Reconstitution avec tenon métallique"]
  );
});

import {
  applyExclusiveEndoCanalStageSelection,
  isEndoCanalStageActName,
  parseJoinedClinicalActs,
} from "./couronneActsGrouping";

test("applyExclusiveEndoCanalStageSelection makes Alésage des canaux and Obturation canalaire mutually exclusive while preserving other acts", () => {
  assert.equal(isEndoCanalStageActName("Alésage des canaux"), true);
  assert.equal(isEndoCanalStageActName("Obturation canalaire"), true);
  assert.equal(isEndoCanalStageActName("alesage des canaux"), true);
  assert.equal(isEndoCanalStageActName("Cavité d'accès"), false);
  assert.equal(isEndoCanalStageActName("Obturation composite"), false);
  assert.equal(isEndoCanalStageActName("Reconstitution avec tenon fibré"), false);

  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(
      ["Alésage des canaux"],
      "Obturation canalaire"
    ),
    ["Obturation canalaire"]
  );
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(
      ["Obturation canalaire"],
      "Alésage des canaux"
    ),
    ["Alésage des canaux"]
  );
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(
      ["Cavité d'accès", "Alésage des canaux"],
      "Obturation canalaire"
    ),
    ["Cavité d'accès", "Obturation canalaire"]
  );
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(
      ["Obturation canalaire", "Reconstitution avec tenon fibré"],
      "Alésage des canalaire".replace("canalaire", "canaux")
    ),
    ["Reconstitution avec tenon fibré", "Alésage des canaux"]
  );

  // Médication canalaire combines with Alésage des canaux, replaces Obturation canalaire, and is replaced by Obturation canalaire
  assert.equal(isEndoCanalStageActName("Médication canalaire"), true);
  assert.equal(isEndoCanalStageActName("Désobturation canalaire"), false);
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(["Alésage des canaux"], "Médication canalaire"),
    ["Alésage des canaux", "Médication canalaire"]
  );
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(["Obturation canalaire"], "Médication canalaire"),
    ["Médication canalaire"]
  );
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(
      ["Alésage des canaux", "Médication canalaire"],
      "Obturation canalaire"
    ),
    ["Obturation canalaire"]
  );
});

test("3-act same-session workflow preserves Obturation canalaire + Tenon + Reconstitution par composite complexe regardless of selection order", () => {
  // Start with Composite complexe + Obturation canalaire, then add Tenon
  assert.deepEqual(
    applyExclusiveTenonSelection(
      ["Reconstitution par composite complexe", "Obturation canalaire"],
      "Reconstitution avec tenon fibré"
    ),
    [
      "Reconstitution par composite complexe",
      "Obturation canalaire",
      "Reconstitution avec tenon fibré",
    ]
  );

  // Start with Tenon + Composite complexe, then add Obturation canalaire
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(
      ["Reconstitution avec tenon métallique", "Reconstitution par composite complexe"],
      "Obturation canalaire"
    ),
    [
      "Reconstitution avec tenon métallique",
      "Reconstitution par composite complexe",
      "Obturation canalaire",
    ]
  );

  // Start with all 3 + Préparation et empreinte, then add Couronne provisoire
  assert.deepEqual(
    applyExclusiveCrownSelection(
      [
        "Obturation canalaire",
        "Reconstitution avec tenon fibré",
        "Reconstitution par composite complexe",
        "Préparation et empreinte",
      ],
      "Couronne provisoire"
    ),
    [
      "Obturation canalaire",
      "Reconstitution avec tenon fibré",
      "Reconstitution par composite complexe",
      "Préparation et empreinte",
      "Couronne provisoire",
    ]
  );
});

test("parseJoinedClinicalActs parses 2, 3+ acts and compound act names with '+' cleanly", () => {
  const known = [
    "Obturation canalaire",
    "Reconstitution avec tenon fibré",
    "Reconstitution par composite complexe",
    "Curetage + calmant",
    "Curetage + pansement provisoire",
  ];

  assert.deepEqual(
    parseJoinedClinicalActs(
      "Obturation canalaire + Reconstitution avec tenon fibré + Reconstitution par composite complexe",
      known
    ),
    [
      "Obturation canalaire",
      "Reconstitution avec tenon fibré",
      "Reconstitution par composite complexe",
    ]
  );

  assert.deepEqual(
    parseJoinedClinicalActs("Curetage + calmant", known),
    ["Curetage + calmant"]
  );

  assert.deepEqual(
    parseJoinedClinicalActs(
      "Curetage + pansement provisoire + Obturation canalaire",
      known
    ),
    ["Curetage + pansement provisoire", "Obturation canalaire"]
  );
});

import { applyExclusiveCoiffageSelection } from "./couronneActsGrouping";

test("applyExclusiveCoiffageSelection makes direct and indirect pulp capping mutually exclusive while preserving obturation acts", () => {
  assert.deepEqual(
    applyExclusiveCoiffageSelection(
      ["Coiffage pulpaire direct : MTA"],
      "Coiffage pulpaire indirect"
    ),
    ["Coiffage pulpaire indirect"]
  );
  assert.deepEqual(
    applyExclusiveCoiffageSelection(
      ["Coiffage pulpaire indirect : Dycal"],
      "Coiffage pulpaire direct : Biodentine"
    ),
    ["Coiffage pulpaire direct : Biodentine"]
  );
  assert.deepEqual(
    applyExclusiveCoiffageSelection(
      ["Obturation : CVI", "Coiffage pulpaire indirect : Hydroxyde de calcium"],
      "Coiffage pulpaire direct : MTA"
    ),
    ["Obturation : CVI", "Coiffage pulpaire direct : MTA"]
  );
});

import {
  applyExclusiveOnlayOverlaySelection,
  buildReconstructionDisplayEntries,
  isOnlayOrOverlayActName,
} from "./couronneActsGrouping";
import { ALL_CLINICAL_ACTS, resolveSoinGroup } from "./quickActsConfig";

test("buildReconstructionDisplayEntries groups Onlay and Overlay into one choice entry and keeps them mutually exclusive", () => {
  const reconActs = ALL_CLINICAL_ACTS.filter(
    (a) => a.category === "Soin dentaire" && resolveSoinGroup(a) === "reconstruction_complexe"
  );

  const grouped = buildReconstructionDisplayEntries(reconActs, false);
  assert.deepEqual(
    grouped.map((e) => (e.kind === "act" ? e.act.name : e.label)),
    [
      "Reconstitution par composite complexe",
      "Reconstitution corono-radiculaire avec tenon",
      "Onlay / Overlay",
    ]
  );

  const group = grouped.find((e) => e.kind === "onlay_overlay_group");
  assert.ok(group && group.kind === "onlay_overlay_group");
  assert.deepEqual(
    group.acts.map((a) => a.name),
    ["Onlay", "Overlay"]
  );

  const searching = buildReconstructionDisplayEntries(
    reconActs.filter((a) => a.name.toLowerCase().includes("overlay")),
    true
  );
  assert.deepEqual(
    searching.map((e) => (e.kind === "act" ? e.act.name : e.label)),
    ["Overlay"]
  );

  assert.equal(isOnlayOrOverlayActName("Onlay"), true);
  assert.equal(isOnlayOrOverlayActName("Overlay"), true);
  assert.equal(isOnlayOrOverlayActName("Inlay-core / Faux moignon"), false);

  assert.deepEqual(
    applyExclusiveOnlayOverlaySelection(["Obturation canalaire", "Onlay"], "Overlay"),
    ["Obturation canalaire", "Overlay"]
  );
  assert.deepEqual(
    applyExclusiveOnlayOverlaySelection(["Overlay"], "Onlay"),
    ["Onlay"]
  );
});

test("custom definitive crown helpers format, extract, classify, and replace other crowns cleanly", () => {
  assert.equal(formatCustomDefinitiveCrownActName("  BioHPP  "), "Couronne : BioHPP");
  assert.equal(formatCustomDefinitiveCrownActName("   "), "");
  assert.equal(formatCustomDefinitiveCrownActName("Couronne : PEEK"), "Couronne : PEEK");

  assert.equal(extractCustomDefinitiveCrownLabel("Couronne : BioHPP"), "BioHPP");
  assert.equal(extractCustomDefinitiveCrownLabel("Couronne (PEEK)"), "PEEK");
  assert.equal(extractCustomDefinitiveCrownLabel("Autre couronne : Or"), "Or");
  assert.equal(extractCustomDefinitiveCrownLabel("Couronne zircone"), "");

  assert.equal(isCustomDefinitiveCrownActName("Couronne : BioHPP"), true);
  assert.equal(isCustomDefinitiveCrownActName("Couronne zircone"), false);
  assert.equal(isCustomDefinitiveCrownActName("Couronne provisoire"), false);
  assert.equal(isCustomDefinitiveCrownActName("Rescellement de couronne"), false);

  assert.equal(isDefinitiveCrownActName("Couronne : BioHPP"), true);
  assert.equal(isSingleToothCrownActName("Couronne : BioHPP"), true);

  assert.deepEqual(
    applyExclusiveCrownSelection(["Couronne provisoire"], "Couronne : BioHPP"),
    ["Couronne : BioHPP"]
  );
  assert.deepEqual(
    applyExclusiveCrownSelection(["Préparation et empreinte", "Couronne zircone"], "Couronne : BioHPP"),
    ["Préparation et empreinte", "Couronne : BioHPP"]
  );
});
