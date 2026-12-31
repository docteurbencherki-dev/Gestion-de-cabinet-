import test from "node:test";
import assert from "node:assert/strict";
import {
  isImplantContext,
  parseSelectedTeeth,
  toggleImplantTooth,
  formatImplantTeethButtonLabel,
  hasImplantTreatment,
  hasCrownOnImplantTreatment,
  collectImplantTeethSet,
  collectCrownOnImplantTeethSet,
  selectToothForPicker,
  shouldClosePickerOnToothClick,
  detectDentitionType,
  replaceEmbeddedToothNumber,
} from "./implantOdontogramHelper";

test("isImplantContext detects Implant from specialtySubType", () => {
  assert.equal(
    isImplantContext({ specialtySubType: "Implant", acteRealise: "" }),
    true
  );
  assert.equal(
    isImplantContext({ specialtySubType: "Prothèse totale", acteRealise: "Empreinte primaire" }),
    false
  );
});

test("isImplantContext detects Implant from act text and existing treatment, except general acts", () => {
  assert.equal(
    isImplantContext({ acteRealise: "Couronne sur implant" }),
    true
  );
  assert.equal(
    isImplantContext({
      initialTreatment: { type: "Prothèse", acte_realise: "Bridge sur implant" },
    }),
    true
  );
  assert.equal(
    isImplantContext({
      isGeneralAct: true,
      specialtySubType: "Implant",
      acteRealise: "Implant",
    }),
    false
  );
});

test("toggleImplantTooth adds, removes, deduplicates and sorts FDI teeth", () => {
  assert.equal(toggleImplantTooth("", "36"), "36");
  assert.equal(toggleImplantTooth("36", "14"), "14, 36");
  assert.equal(toggleImplantTooth("14, 36, 46", "36"), "14, 46");
  assert.equal(toggleImplantTooth("14", "14"), "");
  assert.deepEqual(parseSelectedTeeth(" 14, 14 , 36 "), ["14", "36"]);
});

test("formatImplantTeethButtonLabel formats empty and selected states cleanly", () => {
  assert.deepEqual(formatImplantTeethButtonLabel(""), {
    display: "Choisir",
    hasSelection: false,
    count: 0,
  });
  assert.deepEqual(formatImplantTeethButtonLabel("16, 26"), {
    display: "16, 26",
    hasSelection: true,
    count: 2,
  });
});

test("hasImplantTreatment detects implant acts and ignores versements or unrelated acts", () => {
  assert.equal(hasImplantTreatment(undefined), false);
  assert.equal(hasImplantTreatment([]), false);
  assert.equal(
    hasImplantTreatment([{ acte_realise: "Extraction", type: "Chirurgie" }]),
    false
  );
  assert.equal(
    hasImplantTreatment([{ acte_realise: "Prothèse totale", type: "Prothèse" }]),
    false
  );
  assert.equal(
    hasImplantTreatment([{ acte_realise: "Implant", isVersement: true }]),
    false
  );
  assert.equal(
    hasImplantTreatment([{ acte_realise: "Implant dentaire", type: "Prothèse" }]),
    true
  );
  assert.equal(
    hasImplantTreatment([{ acte_realise: "Couronne sur implant", type: "Prothèse" }]),
    true
  );
  assert.equal(
    hasImplantTreatment([{ description: "Pose implant 36", type: "Chirurgie" }]),
    true
  );
  assert.equal(
    hasImplantTreatment([{ acte_realise: "زرع سن", type: "Prothèse" }]),
    true
  );
});

test("collectImplantTeethSet aggregates implanted tooth numbers from array and comma-separated treatments", () => {
  const result = collectImplantTeethSet([
    { acte_realise: "Implant", toothNumber: ["16", "26"] },
    { acte_realise: "Bridge sur implant", toothNumber: "36, 46" },
    { acte_realise: "Extraction", toothNumber: ["14"] },
    { acte_realise: "Implant", isVersement: true, toothNumber: ["11"] },
  ]);
  assert.deepEqual([...result].sort(), ["16", "26", "36", "46"]);
});

test("hasCrownOnImplantTreatment detects crowns on implant teeth and ignores bare implants or natural crowns", () => {
  assert.equal(hasCrownOnImplantTreatment(undefined), false);
  assert.equal(hasCrownOnImplantTreatment([]), false);

  // Bare implant stages stay uncrowned screw
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Pose d'implant dentaire", type: "Prothèse" },
      { acte_realise: "Vis de cicatrisation (Implant)", type: "Prothèse" },
      { acte_realise: "Empreinte sur implant", type: "Prothèse" },
      { acte_realise: "Pilier implantaire (Abutment)", type: "Prothèse" },
    ]),
    false
  );

  // Natural crown without an implant stays natural root + crown
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Couronne céramo-métallique", type: "Couronne" },
    ]),
    false
  );

  // Tooth 15 / 35 scenario: implant row + crown-on-implant row
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Implant dentaire 15", type: "Prothèse" },
      { acte_realise: "Couronne provisoire sur implant", type: "Prothèse" },
    ]),
    true
  );
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Implant dentaire 35", type: "Prothèse" },
      { acte_realise: "Couronne céramo-métallique sur implant", type: "Prothèse" },
    ]),
    true
  );

  // Separate implant row + generic crown row on same tooth
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Pose d'implant dentaire", type: "Prothèse" },
      { acte_realise: "Couronne zircone", type: "Prothèse" },
    ]),
    true
  );

  // Rescellement / vissage couronne sur implant counts as crowned
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Rescellement / Vissage couronne sur implant", type: "Prothèse" },
    ]),
    true
  );

  // Versements and crown removal/prep do not count
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Couronne sur implant", isVersement: true },
    ]),
    false
  );
  assert.equal(
    hasCrownOnImplantTreatment([
      { acte_realise: "Pose d'implant dentaire", type: "Prothèse" },
      { acte_realise: "Dépose couronne sur implant", type: "Prothèse" },
    ]),
    false
  );
});

test("collectCrownOnImplantTeethSet groups treatments per tooth to catch single and multi-row crowns on implants", () => {
  const result = collectCrownOnImplantTeethSet([
    { acte_realise: "Implant dentaire 15", toothNumber: ["15"] },
    { acte_realise: "Couronne provisoire sur implant", toothNumber: ["15"] },
    { acte_realise: "Implant dentaire 35", toothNumber: ["35"] },
    { acte_realise: "Couronne céramo-métallique", toothNumber: ["35"] },
    { acte_realise: "Pose d'implant dentaire", toothNumber: ["26"] },
    { acte_realise: "Couronne zircone", toothNumber: ["16"] },
    { acte_realise: "Couronne sur implant", isVersement: true, toothNumber: ["46"] },
  ]);
  assert.deepEqual([...result].sort(), ["15", "35"]);
});

import {
  shouldExcludeTreatmentFromToothDetails,
  resolveOdontogramToothClickAction,
} from "./implantOdontogramHelper";

test("shouldExcludeTreatmentFromToothDetails keeps implant treatments and excludes non-implant specialty categories", () => {
  assert.equal(
    shouldExcludeTreatmentFromToothDetails({
      acte_realise: "Implant dentaire 35",
      type: "Prothèse",
    }),
    false
  );
  assert.equal(
    shouldExcludeTreatmentFromToothDetails({
      acte_realise: "Pose d'implant dentaire",
      type: "Chirurgie",
    }),
    false
  );
  assert.equal(
    shouldExcludeTreatmentFromToothDetails({
      acte_realise: "Bridge céramo-métallique",
      type: "Prothèse",
    }),
    true
  );
  assert.equal(
    shouldExcludeTreatmentFromToothDetails({
      acte_realise: "Obturation composite 36",
      type: "Soin dentaire",
    }),
    false
  );
  assert.equal(
    shouldExcludeTreatmentFromToothDetails({
      acte_realise: "Extraction prémolaire 14",
      type: "Chirurgie",
    }),
    false
  );
});

test("resolveOdontogramToothClickAction opens tooth details when clicking an implant tooth", () => {
  assert.deepEqual(
    resolveOdontogramToothClickAction({
      toothNum: "35",
      isTotalProtheseArch: false,
      isImplantTooth: true,
      hasDetailTreatments: false,
      isAbsent: false,
    }),
    { type: "toggle_tooth_details", toothNum: "35" }
  );

  // Even if the tooth had prior treatments or absent state, an implant tooth opens tooth details
  assert.deepEqual(
    resolveOdontogramToothClickAction({
      toothNum: "15",
      isTotalProtheseArch: false,
      isImplantTooth: true,
      hasDetailTreatments: true,
      isAbsent: false,
    }),
    { type: "toggle_tooth_details", toothNum: "15" }
  );

  assert.deepEqual(
    resolveOdontogramToothClickAction({
      toothNum: "36",
      isTotalProtheseArch: false,
      isImplantTooth: false,
      hasDetailTreatments: true,
      isAbsent: false,
    }),
    { type: "toggle_tooth_details", toothNum: "36" }
  );

  assert.deepEqual(
    resolveOdontogramToothClickAction({
      toothNum: "11",
      isTotalProtheseArch: true,
      isImplantTooth: false,
      hasDetailTreatments: false,
      isAbsent: false,
    }),
    { type: "open_specialty", specialty: "Prothèse", subType: "Prothèse totale" }
  );

  assert.deepEqual(
    resolveOdontogramToothClickAction({
      toothNum: "11",
      isTotalProtheseArch: false,
      isImplantTooth: false,
      hasDetailTreatments: false,
      isAbsent: false,
    }),
    { type: "add_act", toothNum: "11" }
  );
});

test("selectToothForPicker replaces tooth in single mode and toggles in multi mode", () => {
  assert.equal(selectToothForPicker("36", "37", "single"), "37");
  assert.equal(selectToothForPicker("14, 15, 16", "26", "single"), "26");
  assert.equal(selectToothForPicker("36", "36", "single"), "36");
  assert.equal(selectToothForPicker("", "46", "single"), "46");
  assert.equal(selectToothForPicker("36", "  ", "single"), "36");

  assert.equal(selectToothForPicker("36", "14", "multi"), "14, 36");
  assert.equal(selectToothForPicker("14, 36", "36", "multi"), "14");

  assert.equal(shouldClosePickerOnToothClick("single"), true);
  assert.equal(shouldClosePickerOnToothClick("multi"), false);
});

test("detectDentitionType identifies primary (51-85) vs permanent FDI teeth", () => {
  assert.equal(detectDentitionType("55"), "temporary");
  assert.equal(detectDentitionType("61"), "temporary");
  assert.equal(detectDentitionType("75"), "temporary");
  assert.equal(detectDentitionType("84"), "temporary");
  assert.equal(detectDentitionType("36"), "permanent");
  assert.equal(detectDentitionType("11, 21"), "permanent");
  assert.equal(detectDentitionType(""), "permanent");
});

test("replaceEmbeddedToothNumber updates standalone old FDI tooth without touching larger numbers", () => {
  assert.equal(
    replaceEmbeddedToothNumber("Obturation composite 36", "36", "37"),
    "Obturation composite 37"
  );
  assert.equal(
    replaceEmbeddedToothNumber("Extraction 18 (tarif 1800)", "18", "28"),
    "Extraction 28 (tarif 1800)"
  );
  assert.equal(
    replaceEmbeddedToothNumber("Obturation composite", "36", "37"),
    "Obturation composite"
  );
  assert.equal(
    replaceEmbeddedToothNumber("Bridge 14, 16", "14, 16", "24"),
    "Bridge 14, 16"
  );
});


