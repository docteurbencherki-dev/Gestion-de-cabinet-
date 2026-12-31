import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  buildLiveToothPreviewProps,
  hasAmalgamFillingTreatment,
  hasCustomMaterialFillingTreatment,
  hasDefinitiveSoinTreatment,
  hasInlayCoreTreatment,
  hasPlacedCrownTreatment,
  hasProvisionalCrownTreatment,
  resolveToothCrownLayers,
} from "./toothPreviewProps";
import {
  AnatomicalToothSvg,
  renderActShapeIcon,
} from "../components/dossier/AnatomicalToothSvg";
import { getActShapeToothProps } from "./actShapeToothProps";
import { ALL_CLINICAL_ACTS, DEFAULT_COURONNE_ACTS } from "./quickActsConfig";
import {
  buildPreparedCrownPaths,
  buildTenonPostPaths,
  buildInlayCorePostPaths,
  buildComplexCompositePaths,
} from "./toothSvgPaths";

test("clean tooth with carie state and no pending act shows carie without treatments", () => {
  const res = buildLiveToothPreviewProps({
    toothNum: "36",
    toothState: "carie",
    existingTreatments: [],
    pendingActeText: "",
    pendingCategory: "Soin dentaire",
  });

  assert.equal(res.toothNum, "36");
  assert.equal(res.isCarie, true);
  assert.equal(res.hasTreatments, false);
  assert.equal(res.categoryKey, null);
  assert.equal(res.hasPendingAct, false);
});

test("selecting Obturation composite updates live preview immediately to definitive blue filling", () => {
  const res = buildLiveToothPreviewProps({
    toothNum: "36",
    toothState: "carie",
    existingTreatments: [],
    pendingActeText: "Obturation composite",
    pendingCategory: "Soin dentaire",
  });

  assert.equal(res.hasTreatments, true);
  assert.equal(res.isCarie, false);
  assert.equal(res.isDefinitiveFilled, true);
  assert.equal(res.isAmalgamFilled, false);
  assert.equal(res.categoryKey, "soin");
  assert.equal(res.hasPendingAct, true);
});

test("selecting Obturation amalgame sets amalgam black filling", () => {
  const res = buildLiveToothPreviewProps({
    toothNum: "37",
    existingTreatments: [],
    pendingActeText: "Obturation amalgame",
    pendingCategory: "Soin dentaire",
  });

  assert.equal(res.isDefinitiveFilled, true);
  assert.equal(res.isAmalgamFilled, true);
  assert.equal(res.categoryKey, "soin");
});

test("selecting Pulpotec sets pulpotomy chamber seal without definitive crown fill", () => {
  const res = buildLiveToothPreviewProps({
    toothNum: "36",
    existingTreatments: [],
    pendingActeText: "Pulpotec",
    pendingCategory: "Soin dentaire",
  });

  assert.equal(res.isPulpotec, true);
  assert.equal(res.isDefinitiveFilled, false);
  assert.equal(res.categoryKey, null);
});

test("Curetage + calmant and Curetage + pansement provisoire both use shallow temporary dressing without access cavity", () => {
  const calmant = buildLiveToothPreviewProps({
    toothNum: "36",
    pendingActeText: "Curetage + calmant",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(calmant.isTemporaryDressing, true);
  assert.equal(calmant.isAccessCavity, false);
  assert.equal(calmant.isDefinitiveFilled, false);

  const shallow = buildLiveToothPreviewProps({
    toothNum: "36",
    pendingActeText: "Curetage + pansement provisoire",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(shallow.isTemporaryDressing, true);
  assert.equal(shallow.isAccessCavity, false);
  assert.equal(shallow.isDefinitiveFilled, false);
});

test("cumulative tooth treatments combine with pending Obturation canalaire and Obturation composite", () => {
  const afterEndo = buildLiveToothPreviewProps({
    toothNum: "36",
    patientId: "p1",
    existingTreatments: [
      {
        id: "t1",
        patientId: "p1",
        toothNumber: ["36"],
        type: "Soin dentaire",
        acte_realise: "Cavité d'accès",
      },
    ],
    pendingActeText: "Obturation canalaire",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(afterEndo.isAccessCavity, true);
  assert.equal(afterEndo.isRootTreated, true);
  assert.equal(afterEndo.isDefinitiveFilled, false);

  const afterComposite = buildLiveToothPreviewProps({
    toothNum: "36",
    patientId: "p1",
    existingTreatments: [
      {
        id: "t1",
        patientId: "p1",
        toothNumber: ["36"],
        type: "Soin dentaire",
        acte_realise: "Obturation canalaire",
      },
    ],
    pendingActeText: "Obturation composite",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(afterComposite.isAccessCavity, true);
  assert.equal(afterComposite.isRootTreated, true);
  assert.equal(afterComposite.isDefinitiveFilled, true);
  assert.equal(afterComposite.categoryKey, "soin");
});

test("editing an existing treatment replaces its old state cleanly in the preview", () => {
  const res = buildLiveToothPreviewProps({
    toothNum: "36",
    patientId: "p1",
    editingTreatmentId: "t1",
    existingTreatments: [
      {
        id: "t1",
        patientId: "p1",
        toothNumber: ["36"],
        type: "Soin dentaire",
        acte_realise: "Obturation amalgame",
      },
    ],
    pendingActeText: "Obturation composite",
    pendingCategory: "Soin dentaire",
  });

  assert.equal(res.isDefinitiveFilled, true);
  assert.equal(res.isAmalgamFilled, false);
});

test("Extraction simple & Extraction chirurgicale show extracted tooth states immediately", () => {
  const simple = buildLiveToothPreviewProps({
    toothNum: "38",
    pendingActeText: "Extraction simple",
    pendingCategory: "Chirurgie",
  });
  assert.equal(simple.isExtracted, true);
  assert.equal(simple.extractionType, "simple");
  assert.equal(simple.categoryKey, "chirurgie");

  const chirurgicale = buildLiveToothPreviewProps({
    toothNum: "38",
    pendingActeText: "Extraction chirurgicale",
    pendingCategory: "Chirurgie",
  });
  assert.equal(chirurgicale.isExtracted, true);
  assert.equal(chirurgicale.extractionType, "chirurgicale");
  assert.equal(chirurgicale.categoryKey, "chirurgie");
});

test("Couronne and Implant states render prosthetics and implant states accurately", () => {
  const crown = buildLiveToothPreviewProps({
    toothNum: "16",
    pendingActeText: "Couronne céramo-métallique",
    pendingCategory: "Couronne",
  });
  assert.equal(crown.categoryKey, "prothese");
  assert.equal(crown.isPreparedCrown, false);
  assert.equal(crown.isImplant, false);

  const crownOnImplant = buildLiveToothPreviewProps({
    toothNum: "16",
    patientId: "p1",
    existingTreatments: [
      {
        id: "imp1",
        patientId: "p1",
        toothNumber: ["16"],
        type: "Prothèse",
        acte_realise: "Pose d'implant",
      },
    ],
    pendingActeText: "Couronne sur implant",
    pendingCategory: "Prothèse",
  });
  assert.equal(crownOnImplant.isImplant, true);
  assert.equal(crownOnImplant.isCrownOnImplant, true);
  assert.equal(crownOnImplant.categoryKey, "prothese");
});

test("Préparation et empreinte sets isPreparedCrown without green crown contour until a crown is placed", () => {
  const prepOnly = buildLiveToothPreviewProps({
    toothNum: "27",
    pendingActeText: "Préparation et empreinte",
    pendingCategory: "Couronne",
  });
  assert.equal(prepOnly.isPreparedCrown, true);
  assert.equal(prepOnly.categoryKey, null);

  const prepAfterEndo = buildLiveToothPreviewProps({
    toothNum: "27",
    patientId: "p1",
    existingTreatments: [
      {
        id: "endo1",
        patientId: "p1",
        toothNumber: ["27"],
        type: "Soin dentaire",
        acte_realise: "Obturation canalaire",
      },
    ],
    pendingActeText: "Préparation et empreinte",
    pendingCategory: "Couronne",
  });
  assert.equal(prepAfterEndo.isRootTreated, true);
  assert.equal(prepAfterEndo.isPreparedCrown, true);
  assert.equal(prepAfterEndo.categoryKey, null);

  const prepThenCrown = buildLiveToothPreviewProps({
    toothNum: "27",
    patientId: "p1",
    existingTreatments: [
      {
        id: "prep1",
        patientId: "p1",
        toothNumber: ["27"],
        type: "Couronne",
        acte_realise: "Préparation et empreinte",
      },
    ],
    pendingActeText: "Couronne zircone",
    pendingCategory: "Couronne",
  });
  assert.equal(prepThenCrown.isPreparedCrown, false);
  assert.equal(prepThenCrown.categoryKey, "prothese");

  const prepWithProvisoire = buildLiveToothPreviewProps({
    toothNum: "27",
    pendingActeText: "Préparation et empreinte + Couronne provisoire",
    pendingCategory: "Couronne",
  });
  assert.equal(prepWithProvisoire.isPreparedCrown, false);
  assert.equal(prepWithProvisoire.categoryKey, "prothese");

  const iconProps = getActShapeToothProps("Préparation et empreinte");
  assert.deepEqual(iconProps, {
    isPreparedCrown: true,
    hasTreatments: true,
    cropPart: "crown",
  });

  const paths = buildPreparedCrownPaths(
    "M 10 58 C 14.5 53, 49.5 53, 54 58 C 57.5 70, 57 88, 53.5 98.5 Z",
    100.5,
    false
  );
  assert.ok(paths.stumpPath.startsWith("M 10.00 58.00"));
  assert.ok(paths.collarLinePath.startsWith("M "));
  assert.ok(paths.highlightPath.startsWith("M "));
});

test("Obturation canalaire + Obturation composite preserves filling inside la taille before and after Couronne provisoire", () => {
  const prepWithComposite = buildLiveToothPreviewProps({
    toothNum: "37",
    patientId: "p1",
    existingTreatments: [
      {
        id: "endo-comp",
        patientId: "p1",
        toothNumber: ["37"],
        type: "Soin dentaire",
        acte_realise: "Obturation canalaire + Obturation composite",
      },
    ],
    pendingActeText: "Préparation et empreinte",
    pendingCategory: "Couronne",
  });
  assert.equal(prepWithComposite.isRootTreated, true);
  assert.equal(prepWithComposite.isDefinitiveFilled, true);
  assert.equal(prepWithComposite.isPreparedCrown, true);
  assert.equal(prepWithComposite.categoryKey, null);

  const crownedWithComposite = buildLiveToothPreviewProps({
    toothNum: "37",
    patientId: "p1",
    existingTreatments: [
      {
        id: "endo-comp",
        patientId: "p1",
        toothNumber: ["37"],
        type: "Soin dentaire",
        acte_realise: "Obturation canalaire + Obturation composite",
      },
      {
        id: "prep-1",
        patientId: "p1",
        toothNumber: ["37"],
        type: "Couronne",
        acte_realise: "Préparation et empreinte",
      },
    ],
    pendingActeText: "Couronne provisoire",
    pendingCategory: "Couronne",
  });
  assert.equal(crownedWithComposite.isRootTreated, true);
  assert.equal(crownedWithComposite.isDefinitiveFilled, true);
  assert.equal(crownedWithComposite.isPreparedCrown, false);
  assert.equal(crownedWithComposite.categoryKey, "prothese");
});

test("combined Obturation composite + Préparation et empreinte in a single session keeps blue composite inside la taille", () => {
  const pendingCombined = buildLiveToothPreviewProps({
    toothNum: "24",
    pendingActeText: "Obturation composite + Préparation et empreinte",
    pendingCategory: "Couronne",
  });
  assert.equal(pendingCombined.isPreparedCrown, true);
  assert.equal(pendingCombined.isDefinitiveFilled, true);
  assert.equal(pendingCombined.isAmalgamFilled, false);
  assert.equal(pendingCombined.categoryKey, null);

  const savedCombined = buildLiveToothPreviewProps({
    toothNum: "24",
    patientId: "p1",
    existingTreatments: [
      {
        id: "combo-1",
        patientId: "p1",
        toothNumber: ["24"],
        type: "Couronne",
        acte_realise: "Obturation composite + Préparation et empreinte",
      },
    ],
  });
  assert.equal(savedCombined.isPreparedCrown, true);
  assert.equal(savedCombined.isDefinitiveFilled, true);
  assert.equal(savedCombined.isAmalgamFilled, false);
  assert.equal(savedCombined.categoryKey, null);

  const reversedOrder = buildLiveToothPreviewProps({
    toothNum: "24",
    pendingActeText: "Préparation et empreinte + Obturation composite",
    pendingCategory: "Couronne",
  });
  assert.equal(reversedOrder.isPreparedCrown, true);
  assert.equal(reversedOrder.isDefinitiveFilled, true);
  assert.equal(reversedOrder.categoryKey, null);

  const amalgamCombo = buildLiveToothPreviewProps({
    toothNum: "24",
    pendingActeText: "Obturation amalgame + Préparation et empreinte",
    pendingCategory: "Couronne",
  });
  assert.equal(amalgamCombo.isPreparedCrown, true);
  assert.equal(amalgamCombo.isDefinitiveFilled, true);
  assert.equal(amalgamCombo.isAmalgamFilled, true);

  const compositeWithCrown = buildLiveToothPreviewProps({
    toothNum: "24",
    pendingActeText: "Obturation composite + Couronne zircone",
    pendingCategory: "Couronne",
  });
  assert.equal(compositeWithCrown.isPreparedCrown, false);
  assert.equal(compositeWithCrown.isDefinitiveFilled, true);
  assert.equal(compositeWithCrown.categoryKey, "prothese");

  const inlayCoreOnly = buildLiveToothPreviewProps({
    toothNum: "24",
    pendingActeText: "Inlay-core / Faux moignon",
    pendingCategory: "Couronne",
  });
  assert.equal(inlayCoreOnly.isDefinitiveFilled, false);

  const facetteComposite = buildLiveToothPreviewProps({
    toothNum: "11",
    pendingActeText: "Facette composite",
    pendingCategory: "Esthétique",
  });
  assert.equal(facetteComposite.isDefinitiveFilled, false);
});

test("Reconstitution par composite complexe sets isComplexComposite distinctly from Obturation composite", () => {
  const simple = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Obturation composite",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(simple.isDefinitiveFilled, true);
  assert.equal(simple.isComplexComposite, false);
  assert.equal(simple.isTenonPost, false);

  const complex = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Reconstitution par composite complexe",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(complex.isDefinitiveFilled, true);
  assert.equal(complex.isComplexComposite, true);
  assert.equal(complex.isTenonPost, false);
  assert.equal(complex.isAmalgamFilled, false);
  assert.equal(complex.categoryKey, "soin");

  const complexAfterEndo = buildLiveToothPreviewProps({
    toothNum: "37",
    patientId: "p1",
    existingTreatments: [
      {
        id: "endo-1",
        patientId: "p1",
        toothNumber: ["37"],
        type: "Soin dentaire",
        acte_realise: "Obturation canalaire",
      },
    ],
    pendingActeText: "Reconstitution par composite complexe",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(complexAfterEndo.isRootTreated, true);
  assert.equal(complexAfterEndo.isComplexComposite, true);
  assert.equal(complexAfterEndo.isDefinitiveFilled, true);

  const paths = buildComplexCompositePaths(
    "M 9.5 58 C 14 53, 50 53, 54.5 58 C 58 70, 57.5 88, 54 98.5 Z",
    5.1,
    53.8,
    100.6
  );
  assert.ok(paths.fillPath.startsWith("M "));
  assert.match(
    paths.junctionLinePath,
    /^M\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+L\s+([-+]?\d*\.?\d+)\s+\2$/
  );
  assert.match(
    paths.bevelLinePath,
    /^M\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+L\s+([-+]?\d*\.?\d+)\s+\2$/
  );
});

test("Reconstitution avec tenon fibré and tenon métallique produce identical odontogram preview props and work with prep/endo", () => {
  const fibre = buildLiveToothPreviewProps({
    toothNum: "46",
    pendingActeText: "Reconstitution avec tenon fibré",
    pendingCategory: "Soin dentaire",
  });
  const metal = buildLiveToothPreviewProps({
    toothNum: "46",
    pendingActeText: "Reconstitution avec tenon métallique",
    pendingCategory: "Soin dentaire",
  });

  assert.deepEqual(fibre, metal);
  assert.equal(fibre.isDefinitiveFilled, true);
  assert.equal(fibre.isAccessCavity, true);
  assert.equal(fibre.isTenonPost, true);
  assert.equal(fibre.isRootTreated, false);
  assert.equal(fibre.isCanalsPrepared, false);
  assert.equal(fibre.isComplexComposite, false);
  assert.equal(fibre.categoryKey, "soin");

  const unifiedStandalone = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Reconstitution corono-radiculaire avec tenon",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(unifiedStandalone.isAccessCavity, true);
  assert.equal(unifiedStandalone.isTenonPost, true);
  assert.equal(unifiedStandalone.isDefinitiveFilled, true);
  assert.equal(unifiedStandalone.isRootTreated, false);
  assert.equal(unifiedStandalone.isCanalsPrepared, false);

  const tenonPlusPrep = buildLiveToothPreviewProps({
    toothNum: "46",
    pendingActeText: "Reconstitution avec tenon fibré + Préparation et empreinte",
    pendingCategory: "Couronne",
  });
  assert.equal(tenonPlusPrep.isTenonPost, true);
  assert.equal(tenonPlusPrep.isAccessCavity, true);
  assert.equal(tenonPlusPrep.isDefinitiveFilled, true);
  assert.equal(tenonPlusPrep.isRootTreated, false);
  assert.equal(tenonPlusPrep.isPreparedCrown, true);
  assert.equal(tenonPlusPrep.categoryKey, null);

  const postPaths = buildTenonPostPaths(
    "M 35.5 56.5 C 43 49, 46.2 34, 45.4 11",
    78,
    56.5
  );
  assert.match(postPaths.fullPostPath, /^M\s+[\d.]+\s+[\d.]+\s+L\s+[\d.]+\s+[\d.]+$/);
  assert.match(postPaths.radicularPostPath, /^M\s+[\d.]+\s+56\.50\s+L\s+[\d.]+\s+[\d.]+$/);
  assert.ok(!postPaths.fullPostPath.includes(" C "));
  assert.ok(postPaths.coronalHeadY > 78 && postPaths.coronalHeadY < 85);
});

test("Obturation canalaire + Tenon + Obturation composite does NOT trigger isComplexComposite, while Reconstitution par composite complexe does", () => {
  const simpleCombo = buildLiveToothPreviewProps({
    toothNum: "28",
    pendingActeText:
      "Obturation canalaire + Reconstitution avec tenon métallique + Obturation composite",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(simpleCombo.isRootTreated, true);
  assert.equal(simpleCombo.isTenonPost, true);
  assert.equal(simpleCombo.isDefinitiveFilled, true);
  assert.equal(simpleCombo.isComplexComposite, false);

  const complexCombo = buildLiveToothPreviewProps({
    toothNum: "28",
    pendingActeText:
      "Obturation canalaire + Reconstitution corono-radiculaire avec tenon + Reconstitution par composite complexe",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(complexCombo.isRootTreated, true);
  assert.equal(complexCombo.isTenonPost, true);
  assert.equal(complexCombo.isDefinitiveFilled, true);
  assert.equal(complexCombo.isComplexComposite, true);

  const unifiedWithPrep = buildLiveToothPreviewProps({
    toothNum: "35",
    pendingActeText:
      "Obturation canalaire + Reconstitution corono-radiculaire avec tenon + Préparation et prise d'empreinte",
    pendingCategory: "Couronne",
  });
  assert.equal(unifiedWithPrep.isRootTreated, true);
  assert.equal(unifiedWithPrep.isTenonPost, true);
  assert.equal(unifiedWithPrep.isPreparedCrown, true);
});

test("Autre matériau d'obturation / Obturation : CVI activates isCustomMaterialFilled without amalgam or complex flags", () => {
  const genericCustom = buildLiveToothPreviewProps({
    toothNum: "47",
    pendingActeText: "Autre matériau d'obturation",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(genericCustom.isDefinitiveFilled, true);
  assert.equal(genericCustom.isCustomMaterialFilled, true);
  assert.equal(genericCustom.isAmalgamFilled, false);
  assert.equal(genericCustom.isComplexComposite, false);
  assert.equal(genericCustom.categoryKey, "soin");

  const customWithEndo = buildLiveToothPreviewProps({
    toothNum: "47",
    pendingActeText: "Obturation canalaire + Obturation : CVI",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(customWithEndo.isRootTreated, true);
  assert.equal(customWithEndo.isDefinitiveFilled, true);
  assert.equal(customWithEndo.isCustomMaterialFilled, true);
  assert.equal(customWithEndo.isAmalgamFilled, false);
  assert.equal(customWithEndo.isComplexComposite, false);

  const compositeAct = buildLiveToothPreviewProps({
    toothNum: "47",
    pendingActeText: "Obturation composite",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(compositeAct.isDefinitiveFilled, true);
  assert.equal(compositeAct.isCustomMaterialFilled, false);
  assert.equal(compositeAct.isAmalgamFilled, false);

  const savedCustom = [{ acte_realise: "Obturation : Biodentine", categorie: "Soin dentaire" }];
  assert.equal(hasCustomMaterialFillingTreatment(savedCustom), true);
  assert.equal(hasAmalgamFillingTreatment(savedCustom), false);
});

test("Médication canalaire sets isCanalsMedicated without definitive fill or red obturation, and combines with Alésage", () => {
  const medOnly = buildLiveToothPreviewProps({
    toothNum: "47",
    pendingActeText: "Médication canalaire",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(medOnly.isCanalsMedicated, true);
  assert.equal(medOnly.isAccessCavity, true);
  assert.equal(medOnly.isRootTreated, false);
  assert.equal(medOnly.isDefinitiveFilled, false);

  const medWithPrep = buildLiveToothPreviewProps({
    toothNum: "47",
    pendingActeText: "Alésage des canaux + Médication canalaire + Curetage + pansement provisoire",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(medWithPrep.isCanalsMedicated, true);
  assert.equal(medWithPrep.isCanalsPrepared, true);
  assert.equal(medWithPrep.isTemporaryDressing, true);
  assert.equal(medWithPrep.isRootTreated, false);
  assert.equal(medWithPrep.isDefinitiveFilled, false);

  for (const act of ["Désobturation canalaire", "Desobturation"]) {
    const res = buildLiveToothPreviewProps({
      toothNum: "27",
      pendingActeText: act,
      pendingCategory: "Soin dentaire",
    });
    assert.equal(res.isAccessCavity, true, act);
    assert.equal(res.isCanalsPrepared, true, act);
    assert.equal(res.isRootTreated, false, act);
    assert.equal(res.isCanalsMedicated, false, act);
    assert.equal(res.isDefinitiveFilled, false, act);
    assert.equal(res.categoryKey, null, act);

    const svg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, res));
    assert.ok(svg.includes('data-open-sunken-cavity="true"'), `${act} should render open access cavity`);
    assert.ok(svg.includes('data-canal-state="prepared"'), `${act} should render empty prepared canals`);
    assert.ok(!svg.includes('data-anatomical-pulp="true"'), `${act} should hide natural pink pulp`);
  }

  for (const act of ["Retrait d'instrument", "Bypass"]) {
    const res = buildLiveToothPreviewProps({
      toothNum: "47",
      pendingActeText: act,
      pendingCategory: "Soin dentaire",
    });
    assert.equal(res.isAccessCavity, false);
    assert.equal(res.isRootTreated, false);
    assert.equal(res.isCanalsMedicated, false);
    assert.equal(res.isDefinitiveFilled, false);
    assert.equal(res.categoryKey, null);
  }
});

test("Coiffage pulpaire direct/indirect draws no odontogram visual on its own, while preserving adjacent Obturation : CVI", () => {
  for (const act of [
    "Coiffage pulpaire direct",
    "Coiffage pulpaire direct : MTA",
    "Coiffage pulpaire indirect",
    "Coiffage pulpaire indirect : CVI",
    "Coiffage pulpaire indirect : Hydroxyde de calcium",
    "Coiffage pulpaire direct : Composite fluide",
  ]) {
    const res = buildLiveToothPreviewProps({
      toothNum: "47",
      pendingActeText: act,
      pendingCategory: "Soin dentaire",
    });
    assert.equal(res.isDefinitiveFilled, false, act);
    assert.equal(res.isCanalsMedicated, false, act);
    assert.equal(res.isRootTreated, false, act);
    assert.equal(res.isAccessCavity, false, act);
    assert.equal(res.categoryKey, null, act);
  }

  const comboIndirect = buildLiveToothPreviewProps({
    toothNum: "47",
    pendingActeText: "Obturation : CVI + Coiffage pulpaire indirect : Hydroxyde de calcium",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(comboIndirect.isDefinitiveFilled, true);
  assert.equal(comboIndirect.isCustomMaterialFilled, true);
  assert.equal(comboIndirect.isCanalsMedicated, false);
  assert.equal(comboIndirect.isRootTreated, false);
});

import { buildOnlayPaths, buildOverlayPaths } from "./toothSvgPaths";

test("Onlay and Overlay set distinct preview flags under soin and build distinct indirect restoration SVG paths", () => {
  const onlay = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Onlay",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(onlay.isOnlay, true);
  assert.equal(onlay.isOverlay, false);
  assert.equal(onlay.categoryKey, "soin");

  const overlay = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Overlay",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(overlay.isOverlay, true);
  assert.equal(overlay.isOnlay, false);
  assert.equal(overlay.categoryKey, "soin");

  const onlaySavedWithoutCat = buildLiveToothPreviewProps({
    toothNum: "37",
    patientId: "p1",
    existingTreatments: [
      { id: "onl-1", patientId: "p1", toothNumber: ["37"], acte_realise: "Onlay" },
    ],
  });
  assert.equal(onlaySavedWithoutCat.isOnlay, true);
  assert.equal(onlaySavedWithoutCat.categoryKey, "soin");

  const onlayPaths = buildOnlayPaths(
    "M 9.5 58 C 14 53, 50 53, 54.5 58 C 58 70, 57.5 88, 54 98.5 Z",
    5.1,
    53.8,
    100.6
  );
  const overlayPaths = buildOverlayPaths(
    "M 9.5 58 C 14 53, 50 53, 54.5 58 C 58 70, 57.5 88, 54 98.5 Z",
    5.1,
    53.8,
    100.6
  );
  assert.ok(onlayPaths.fillPath.startsWith("M "));
  assert.ok(overlayPaths.fillPath.startsWith("M "));
  assert.notEqual(onlayPaths.fillPath, overlayPaths.fillPath);
});

test("bare empreinte without preparation or taille does not trigger isPreparedCrown", () => {
  const bareEmpreinte = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "empreinte",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(bareEmpreinte.isPreparedCrown, false);

  const endoWithEmpreinte = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Obturation canalaire empreinte",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(endoWithEmpreinte.isPreparedCrown, false);
  assert.equal(endoWithEmpreinte.isRootTreated, true);

  const explicitPrep = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Préparation et prise d'empreinte",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(explicitPrep.isPreparedCrown, true);
});

test("saving arbitrary free text like Hhhh under Soin dentaire never renders a blue composite filling", () => {
  for (const freeText of ["Hhhh", "contrôle", "note perso", "empreinte", ""]) {
    const savedFreeTx = [
      {
        id: `tx-${freeText || "empty"}`,
        patientId: "p1",
        toothNumber: ["21"],
        type: "Soin dentaire",
        acte_realise: freeText,
        description: freeText === "" ? "Observation libre" : undefined,
      },
    ];

    assert.equal(
      hasDefinitiveSoinTreatment(savedFreeTx, (t) => t.type === "Soin dentaire"),
      false,
      `Expected hasDefinitiveSoinTreatment=false for "${freeText}"`
    );

    const preview = buildLiveToothPreviewProps({
      toothNum: "21",
      patientId: "p1",
      existingTreatments: savedFreeTx,
    });
    assert.equal(preview.hasTreatments, true);
    assert.equal(preview.isCarie, false);
    assert.equal(preview.isDefinitiveFilled, false);
    assert.equal(preview.categoryKey, null);
  }

  for (const validSoinAct of [
    "Obturation composite",
    "Obturation amalgame",
    "Obturation : CVI",
    "Reconstitution corono-radiculaire avec tenon",
    "Reconstitution par composite complexe",
    "Onlay",
    "Overlay",
  ]) {
    const savedValid = [
      {
        id: `valid-${validSoinAct}`,
        patientId: "p1",
        toothNumber: ["21"],
        type: "Soin dentaire",
        acte_realise: validSoinAct,
      },
    ];
    assert.equal(
      hasDefinitiveSoinTreatment(savedValid, (t) => t.type === "Soin dentaire"),
      true,
      `Expected hasDefinitiveSoinTreatment=true for "${validSoinAct}"`
    );
  }
});

test("Onlay and Overlay cover access cavities and temporary dressings without being cut in SVG output", () => {
  const priorActs = [
    "Cavité d'accès",
    "Obturation canalaire",
    "Alésage des canaux",
    "Médication canalaire",
    "Laisser la dent ouverte",
    "Curetage + pansement provisoire",
    "Curetage + calmant",
    "Pulpotec",
    "Reconstitution corono-radiculaire avec tenon",
    "Obturation composite",
  ];

  for (const indirectAct of ["Onlay", "Overlay"] as const) {
    for (const priorAct of priorActs) {
      const preview = buildLiveToothPreviewProps({
        toothNum: "37",
        patientId: "p1",
        existingTreatments: [
          {
            id: `prior-${priorAct}`,
            patientId: "p1",
            toothNumber: ["37"],
            type: "Soin dentaire",
            acte_realise: priorAct,
          },
        ],
        pendingActeText: indirectAct,
        pendingCategory: "Soin dentaire",
      });

      const layers = resolveToothCrownLayers(preview);
      assert.equal(layers.showIndirectCeramicRestoration, true, `${priorAct} + ${indirectAct}`);
      assert.equal(layers.showOpenSunkenCavity, false, `${priorAct} + ${indirectAct}`);
      assert.equal(layers.showTemporaryDressing, false, `${priorAct} + ${indirectAct}`);
      assert.equal(layers.showAccessMask, false, `${priorAct} + ${indirectAct}`);

      const svg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, preview));
      const expectedAttr = indirectAct === "Overlay" ? 'data-overlay="true"' : 'data-onlay="true"';
      assert.ok(svg.includes(expectedAttr), `Expected ${expectedAttr} for ${priorAct} + ${indirectAct}`);
      assert.ok(!svg.includes("data-open-sunken-cavity"), `No open cavity over ${priorAct} + ${indirectAct}`);
      assert.ok(!svg.includes("data-temporary-dressing"), `No temporary dressing over ${priorAct} + ${indirectAct}`);
      assert.ok(!svg.includes("<mask "), `No access cutout mask for ${priorAct} + ${indirectAct}`);
    }
  }

  // Also verify combined core materials stay visible underneath Onlay/Overlay without an open cavity
  for (const coreAct of [
    "Reconstitution par composite complexe",
    "Obturation amalgame",
    "Obturation : CVI",
  ]) {
    const preview = buildLiveToothPreviewProps({
      toothNum: "46",
      pendingActeText: `Obturation canalaire + ${coreAct} + Overlay`,
      pendingCategory: "Soin dentaire",
    });
    const layers = resolveToothCrownLayers(preview);
    assert.equal(layers.showIndirectCeramicRestoration, true, coreAct);
    assert.equal(layers.showDefinitiveFilling, true, coreAct);
    assert.equal(layers.showOpenSunkenCavity, false, coreAct);
    assert.equal(layers.showTemporaryDressing, false, coreAct);
  }

  // Regression: without Onlay/Overlay, access cavity and temporary dressing still render
  const openOnly = resolveToothCrownLayers(
    buildLiveToothPreviewProps({
      toothNum: "37",
      pendingActeText: "Cavité d'accès",
      pendingCategory: "Soin dentaire",
    })
  );
  assert.equal(openOnly.showOpenSunkenCavity, true);
  assert.equal(openOnly.showAccessMask, true);

  const dressingOnly = resolveToothCrownLayers(
    buildLiveToothPreviewProps({
      toothNum: "37",
      pendingActeText: "Curetage + pansement provisoire",
      pendingCategory: "Soin dentaire",
    })
  );
  assert.equal(dressingOnly.showTemporaryDressing, true);
  assert.equal(dressingOnly.showAccessMask, true);

  const pulpotecOnly = resolveToothCrownLayers(
    buildLiveToothPreviewProps({
      toothNum: "37",
      pendingActeText: "Pulpotec",
      pendingCategory: "Soin dentaire",
    })
  );
  assert.equal(pulpotecOnly.showOpenSunkenCavity, true);
  assert.equal(pulpotecOnly.showAccessMask, true);

  // Surgery / extraction suppresses indirect ceramic restoration
  const extracted = resolveToothCrownLayers({
    isOverlay: true,
    categoryKey: "chirurgie",
  });
  assert.equal(extracted.showIndirectCeramicRestoration, false);
});

function stripSvgInstanceIds(markup: string): string {
  return markup.replace(/-[0-9a-zA-Z_-]+(?=-[0-9a-zA-Z_-]*["')])|id="([^"]+)"|url\(#([^)]+)\)/g, (m, id, url) => {
    if (id) return `id="${id.replace(/-[^-]+$/, "")}"`;
    if (url) return `url(#${url.replace(/-[^-]+$/, "")})`;
    return m;
  });
}

test("Inlay-core / Faux moignon renders cast metallic stump + tapered post and standalone option icon", () => {
  const standalone = buildLiveToothPreviewProps({
    toothNum: "27",
    pendingActeText: "Inlay-core / Faux moignon",
    pendingCategory: "Couronne",
  });
  assert.equal(standalone.isInlayCore, true);
  assert.equal(standalone.isDefinitiveFilled, false);
  assert.equal(standalone.isPreparedCrown, false);
  assert.equal(standalone.categoryKey, null);
  assert.equal(hasInlayCoreTreatment([{ acte_realise: "Inlay-core / Faux moignon" }]), true);
  assert.equal(hasInlayCoreTreatment([{ acte_realise: "Onlay" }]), false);

  const svg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, standalone));
  assert.ok(svg.includes('data-inlay-core="true"'));
  assert.ok(svg.includes('data-inlay-core-stump="true"'));
  assert.ok(svg.includes('data-inlay-core-post="true"'));
  assert.ok(!svg.includes("data-prepared-tooth"));
  assert.ok(!svg.includes("data-crowned-over-prep"));
  assert.ok(!svg.includes("data-open-sunken-cavity"));
  assert.ok(!svg.includes("data-temporary-dressing"));

  // Combined with prior Cavité d'accès, Pansement, and Obturation canalaire: no open cutout
  const withEndo = buildLiveToothPreviewProps({
    toothNum: "27",
    patientId: "p1",
    existingTreatments: [
      {
        id: "e1",
        patientId: "p1",
        toothNumber: ["27"],
        type: "Soin dentaire",
        acte_realise: "Cavité d'accès + Obturation canalaire + Curetage + pansement provisoire",
      },
    ],
    pendingActeText: "Inlay-core / Faux moignon",
    pendingCategory: "Couronne",
  });
  assert.equal(withEndo.isInlayCore, true);
  assert.equal(withEndo.isRootTreated, true);
  const withEndoSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, withEndo));
  assert.ok(withEndoSvg.includes('data-inlay-core="true"'));
  assert.ok(!withEndoSvg.includes("data-open-sunken-cavity"));
  assert.ok(!withEndoSvg.includes("data-temporary-dressing"));
  assert.ok(!withEndoSvg.includes("<mask "));

  // Combined with Couronne zircone: crown covers the core while keeping inlay-core post & metallic core visible
  const withCrown = buildLiveToothPreviewProps({
    toothNum: "27",
    pendingActeText: "Inlay-core / Faux moignon + Couronne zircone",
    pendingCategory: "Couronne",
  });
  assert.equal(withCrown.isInlayCore, true);
  assert.equal(withCrown.categoryKey, "prothese");
  const withCrownSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, withCrown));
  assert.ok(withCrownSvg.includes('data-crowned-over-prep="true"'));
  assert.ok(withCrownSvg.includes('data-inlay-core="true"'));
  assert.ok(withCrownSvg.includes('data-inlay-core-post="true"'));

  // Standalone option icon box
  const optionIcon = renderToStaticMarkup(
    React.createElement(React.Fragment, null, renderActShapeIcon("Inlay-core / Faux moignon"))
  );
  assert.ok(optionIcon.includes('data-inlay-core-option-only="true"'));

  // Tapered post geometry helper
  const post = buildInlayCorePostPaths(
    "M 35.5 56.5 C 43 49, 46.2 34, 45.4 11",
    78,
    56.5
  );
  assert.ok(post.fillPath.endsWith(" Z"));
  assert.ok(!post.strokePath.endsWith(" Z"));
  assert.ok(post.baseY > 56.5);
  assert.ok(post.tipY < post.baseY);
});

test("acts without button icons draw zero odontogram visuals (matching an untreated tooth)", () => {
  const blankSvg = stripSvgInstanceIds(
    renderToStaticMarkup(
      React.createElement(
        AnatomicalToothSvg,
        buildLiveToothPreviewProps({ toothNum: "36" })
      )
    )
  );

  const quickCategories = new Set(["Soin dentaire", "Couronne", "Visite", "Urgence"]);
  const iconlessActs = [...ALL_CLINICAL_ACTS, ...DEFAULT_COURONNE_ACTS].filter(
    (act) => quickCategories.has(act.category) && getActShapeToothProps(act.name) === null
  );
  assert.ok(iconlessActs.length >= 6);

  for (const act of iconlessActs) {
    const preview = buildLiveToothPreviewProps({
      toothNum: "36",
      pendingActeText: act.name,
      pendingCategory: act.category,
    });
    assert.equal(preview.isDefinitiveFilled, false, act.name);
    assert.equal(preview.isAccessCavity, false, act.name);
    assert.equal(preview.isTemporaryDressing, false, act.name);
    assert.equal(preview.isOpenTooth, false, act.name);
    assert.equal(preview.isRootTreated, false, act.name);
    assert.equal(preview.isCanalsMedicated, false, act.name);
    assert.equal(preview.isCanalsPrepared, false, act.name);
    assert.equal(preview.isPulpotec, false, act.name);
    assert.equal(preview.isPreparedCrown, false, act.name);
    assert.equal(preview.isInlayCore, false, act.name);
    assert.equal(preview.isOnlay, false, act.name);
    assert.equal(preview.isOverlay, false, act.name);
    assert.equal(preview.isTenonPost, false, act.name);
    assert.equal(preview.isExtracted, false, act.name);
    assert.equal(preview.isImplant, false, act.name);
    assert.equal(
      hasPlacedCrownTreatment([{ acte_realise: act.name, type: act.category }]),
      false,
      act.name
    );

    const renderedSvg = stripSvgInstanceIds(
      renderToStaticMarkup(React.createElement(AnatomicalToothSvg, preview))
    );
    if (/coiffage\s+pulpaire\s+direct/i.test(act.name)) {
      assert.match(renderedSvg, /data-direct-coiffage-plug="true"/, act.name);
      assert.match(renderedSvg, /data-anatomical-pulp="true"/, act.name);
    } else {
      assert.equal(renderedSvg, blankSvg, `Expected untouched tooth SVG for "${act.name}"`);
    }
  }

  // Rescellement under Soin dentaire or Prothèse stays blank too, while combined with a real crown still shows crown
  assert.equal(
    hasPlacedCrownTreatment([{ acte_realise: "Rescellement de couronne", type: "Couronne" }]),
    false
  );
  assert.equal(
    hasPlacedCrownTreatment([{ acte_realise: "Rescellement de couronne", type: "Prothèse" }]),
    false
  );
  assert.equal(
    hasPlacedCrownTreatment([
      { acte_realise: "Couronne zircone + Rescellement de couronne", type: "Couronne" },
    ]),
    true
  );
});

test("Couronne provisoire renders in yellow on natural teeth and implants, and definitive crowns revert to green", () => {
  assert.equal(
    hasProvisionalCrownTreatment([
      { acte_realise: "Couronne provisoire", type: "Couronne" },
    ]),
    true
  );
  assert.equal(
    hasProvisionalCrownTreatment([
      { acte_realise: "Couronne provisoire", type: "Couronne" },
      { acte_realise: "Couronne zircone", type: "Couronne" },
    ]),
    false
  );
  assert.equal(
    hasProvisionalCrownTreatment([
      { acte_realise: "Couronne : BioHPP", type: "Couronne" },
    ]),
    false
  );

  const provPreview = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Couronne provisoire",
    pendingCategory: "Couronne",
  });
  assert.equal(provPreview.isProvisionalCrown, true);
  assert.equal(provPreview.categoryKey, "prothese");

  const provSvg = renderToStaticMarkup(
    React.createElement(AnatomicalToothSvg, provPreview)
  );
  assert.match(provSvg, /data-provisional-crown="true"/);
  assert.match(provSvg, /#FEF08A/i);
  assert.match(provSvg, /#EAB308/i);
  assert.match(provSvg, /#A16207/i);

  const defPreview = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Couronne : BioHPP",
    pendingCategory: "Couronne",
  });
  assert.equal(defPreview.isProvisionalCrown, false);
  assert.equal(defPreview.categoryKey, "prothese");

  const defSvg = renderToStaticMarkup(
    React.createElement(AnatomicalToothSvg, defPreview)
  );
  assert.doesNotMatch(defSvg, /data-provisional-crown="true"/);
  assert.match(defSvg, /#10B981/i);

  const provIconProps = getActShapeToothProps("Couronne provisoire");
  assert.equal(provIconProps?.isProvisionalCrown, true);
  assert.equal(provIconProps?.isCrowned, true);

  const provImplantIconProps = getActShapeToothProps("Couronne provisoire sur implant");
  assert.equal(provImplantIconProps?.isProvisionalCrown, true);
  assert.equal(provImplantIconProps?.isCrownOnImplant, true);

  const provImplantSvg = renderToStaticMarkup(
    React.createElement(AnatomicalToothSvg, {
      toothNum: "15",
      isImplant: true,
      isCrownOnImplant: true,
      isProvisionalCrown: true,
      hasTreatments: true,
      categoryKey: "prothese",
    })
  );
  assert.match(provImplantSvg, /data-provisional-crown="true"/);
  assert.match(provImplantSvg, /#FEF08A/i);
  assert.match(provImplantSvg, /#EAB308/i);
});

test("Coiffage pulpaire direct/indirect renders a dark base layer at the bottom of fillings, complex composites, onlays/overlays, and temporary dressings, while keeping option icons empty", () => {
  // Option box icons must remain null (no emoji / thumbnail)
  assert.equal(getActShapeToothProps("Coiffage pulpaire direct"), null);
  assert.equal(getActShapeToothProps("Coiffage pulpaire indirect"), null);
  assert.equal(getActShapeToothProps("Coiffage pulpaire direct : MTA"), null);
  assert.equal(getActShapeToothProps("Coiffage pulpaire indirect : Biodentine"), null);

  // Coiffage pulpaire direct alone renders the rounded off-white/gray plug while keeping natural pulp & nerves visible
  const alonePreview = buildLiveToothPreviewProps({
    toothNum: "46",
    pendingActeText: "Coiffage pulpaire direct : MTA",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(alonePreview.hasCoiffagePulpaire, true);
  assert.equal(alonePreview.coiffageKind, "direct");
  assert.equal(alonePreview.isDefinitiveFilled, false);
  const aloneSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, alonePreview));
  assert.match(aloneSvg, /data-direct-coiffage-plug="true"/);
  assert.match(aloneSvg, /data-direct-coiffage-rounded="true"/);
  assert.match(aloneSvg, /data-direct-coiffage-fill="offwhite-gray"/);
  assert.match(aloneSvg, /data-anatomical-pulp="true"/);
  assert.doesNotMatch(aloneSvg, /data-pulpotec-residual-pulp="true"/);
  const aloneDirectPath = aloneSvg.match(/<path[^>]*d="([^"]+)"[^>]*data-direct-coiffage-rounded="true"/);
  assert.ok(aloneDirectPath, "Expected rounded path for direct coiffage");
  assert.equal((aloneDirectPath[1].match(/ Q /g) || []).length, 4, "Expected 4 rounded corners on direct coiffage plug");
  assert.match(aloneSvg, /#E2E8F0/i);
  assert.match(aloneSvg, /#64748B/i);

  // Coiffage pulpaire indirect alone stays blank (no standalone filling/icon)
  const aloneIndirectPreview = buildLiveToothPreviewProps({
    toothNum: "46",
    pendingActeText: "Coiffage pulpaire indirect : Hydroxyde de calcium",
    pendingCategory: "Soin dentaire",
  });
  const aloneIndirectSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, aloneIndirectPreview));
  assert.doesNotMatch(aloneIndirectSvg, /data-coiffage-base="true"/);

  // Composite + Coiffage pulpaire indirect
  const compIndirect = buildLiveToothPreviewProps({
    toothNum: "46",
    pendingActeText: "Obturation composite + Coiffage pulpaire indirect : Hydroxyde de calcium",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(compIndirect.isDefinitiveFilled, true);
  assert.equal(compIndirect.coiffageKind, "indirect");
  const compIndirectSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, compIndirect));
  assert.match(compIndirectSvg, /data-definitive-filling="true"/);
  assert.match(compIndirectSvg, /data-coiffage-base="true"/);
  assert.match(compIndirectSvg, /data-coiffage-kind="indirect"/);
  assert.doesNotMatch(compIndirectSvg, /#0F172A/i);
  assert.doesNotMatch(compIndirectSvg, /#334155/i);
  assert.match(compIndirectSvg, /#CBD5E1/i);
  assert.match(compIndirectSvg, /#E2E8F0/i);
  assert.match(compIndirectSvg, /#F8FAFC/i);
  assert.doesNotMatch(
    compIndirectSvg,
    /data-coiffage-base="true"[\s\S]*?<line/i,
    "Expected no divider/border line inside borderless indirect coiffage"
  );
  assert.match(
    compIndirectSvg,
    /coiffage-stroke-clip-/,
    "Expected composite outline stroke to be clipped above the borderless indirect coiffage band"
  );
  const indirectBandY = Number(
    compIndirectSvg.match(/data-coiffage-base="true"[\s\S]*?<rect[^>]*y="([\d.]+)"/)?.[1]
  );
  assert.ok(indirectBandY >= 77, `Expected indirect coiffage to stay above pulp chamber roof (got y=${indirectBandY})`);

  // Composite + Coiffage pulpaire direct (rounded off-white/gray plug touching pulp chamber roof, vital pulp & nerves visible)
  const compDirect = buildLiveToothPreviewProps({
    toothNum: "36",
    pendingActeText: "Obturation composite + Coiffage pulpaire direct : MTA",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(compDirect.coiffageKind, "direct");
  const compDirectSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, compDirect));
  assert.match(compDirectSvg, /data-coiffage-base="true"/);
  assert.match(compDirectSvg, /data-coiffage-kind="direct"/);
  assert.match(compDirectSvg, /data-direct-coiffage-plug="true"/);
  assert.match(compDirectSvg, /data-direct-coiffage-rounded="true"/);
  assert.match(compDirectSvg, /data-anatomical-pulp="true"/);
  assert.doesNotMatch(compDirectSvg, /#09090B/i);
  assert.match(compDirectSvg, /#E2E8F0/i);
  const directPathTag = compDirectSvg.match(/<path[^>]*data-direct-coiffage-rounded="true"[^>]*>/);
  const directD = directPathTag?.[0].match(/\sd="([^"]+)"/)?.[1] ?? "";
  assert.ok((directD.match(/\bQ\s/g) || []).length >= 4, `Expected >=4 rounded Q corners in "${directD}"`);
  assert.match(directPathTag?.[0] ?? "", /stroke="none"/, "Expected no border stroke on direct coiffage plug");
  assert.doesNotMatch(directPathTag?.[0] ?? "", /stroke="#64748B"/i);

  // Blue composite base width matches direct coiffage plug width continuously (no narrow ledge)
  const fillingPathD =
    compDirectSvg.match(/data-definitive-filling="true"[\s\S]*?<path[^>]*\sd="([^"]+)"/)?.[1] ?? "";
  const fillingPts = fillingPathD.match(/M\s+([\d.]+)\s+[\d.]+\s+L\s+([\d.]+)\s+([\d.]+)\s+L\s+([\d.]+)\s+[\d.]+\s+L\s+([\d.]+)/);
  assert.ok(fillingPts, `Expected continuous direct-coiffage filling path, got "${fillingPathD}"`);
  const fillBottomWidth = Number(fillingPts[4]) - Number(fillingPts[2]);
  assert.ok(fillBottomWidth >= 20, `Expected composite bottom width to match molar direct coiffage plug (got ${fillBottomWidth})`);

  // Amalgam + Coiffage direct keeps the off-white/gray rounded plug cleanly visible over vital pulp
  const amalgamDirect = buildLiveToothPreviewProps({
    toothNum: "47",
    pendingActeText: "Obturation amalgame + Coiffage pulpaire direct : Biodentine",
    pendingCategory: "Soin dentaire",
  });
  const amalgamSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, amalgamDirect));
  assert.match(amalgamSvg, /data-direct-coiffage-plug="true"/);
  assert.match(amalgamSvg, /data-anatomical-pulp="true"/);
  assert.match(amalgamSvg, /#E2E8F0/i);

  // Custom material (CVI), complex composite, Onlay, Overlay, and Temporary dressing
  for (const act of [
    "Obturation : CVI + Coiffage pulpaire indirect : Hydroxyde de calcium",
    "Reconstitution par composite complexe + Coiffage pulpaire direct : MTA",
    "Onlay + Coiffage pulpaire indirect : Biodentine",
    "Overlay + Coiffage pulpaire direct : MTA",
    "Curetage + pansement provisoire + Coiffage pulpaire direct : MTA",
  ]) {
    const p = buildLiveToothPreviewProps({
      toothNum: "46",
      pendingActeText: act,
      pendingCategory: "Soin dentaire",
    });
    const svg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, p));
    assert.match(svg, /data-coiffage-base="true"/, `Expected coiffage base/plug for "${act}"`);
    assert.match(svg, /data-anatomical-pulp="true"/, `Expected vital pulp visible for "${act}"`);
  }

  // Saved multi-session history: prior filling + later coiffage (or vice versa)
  const crossSession = buildLiveToothPreviewProps({
    toothNum: "36",
    patientId: "p1",
    existingTreatments: [
      { id: "c1", patientId: "p1", toothNumber: ["36"], type: "Soin dentaire", acte_realise: "Coiffage pulpaire indirect : Hydroxyde de calcium" },
      { id: "c2", patientId: "p1", toothNumber: ["36"], type: "Soin dentaire", acte_realise: "Obturation composite" },
    ],
  });
  assert.equal(crossSession.coiffageKind, "indirect");
  assert.equal(crossSession.isDefinitiveFilled, true);
  const crossSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, crossSession));
  assert.match(crossSvg, /data-coiffage-base="true"/);

  // Filling without coiffage has no dark capping base
  const plainComp = buildLiveToothPreviewProps({
    toothNum: "46",
    pendingActeText: "Obturation composite",
    pendingCategory: "Soin dentaire",
  });
  const plainCompSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, plainComp));
  assert.doesNotMatch(plainCompSvg, /data-coiffage-base="true"/);
});

test("Pulpotec keeps soft residual root pulp visible with Obturation composite, amalgame, Onlay/Overlay, Pansement, and alone", () => {
  for (const act of [
    "Pulpotec + Obturation composite",
    "Pulpotec + Obturation amalgame",
    "Pulpotec + Autre matériau d'obturation",
    "Pulpotec + Onlay",
    "Pulpotec + Overlay",
    "Pulpotec + Pansement",
    "Pulpotec",
  ]) {
    const props = buildLiveToothPreviewProps({
      toothNum: "37",
      pendingActeText: act,
      pendingCategory: "Soin dentaire",
    });
    const svg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, props));
    assert.ok(
      svg.includes('data-pulpotec-residual-pulp="true"'),
      `Expected residual root pulp for "${act}"`
    );
    assert.ok(
      svg.includes('data-pulpotec-chamber="true"'),
      `Expected anatomical Pulpotec chamber for "${act}"`
    );
    assert.ok(
      svg.includes('data-pulpotec-fill="purple"'),
      `Expected purple Pulpotec chamber fill for "${act}"`
    );
    assert.ok(
      svg.includes('data-pulpotec-rounded="true"'),
      `Expected rounded-corner Pulpotec chamber path for "${act}"`
    );
    const pulpotecPathMatch = svg.match(/<path[^>]*d="([^"]+)"[^>]*data-pulpotec-rounded="true"/);
    assert.ok(pulpotecPathMatch, `Expected rounded path element for "${act}"`);
    assert.equal(
      (pulpotecPathMatch[1].match(/ Q /g) || []).length,
      4,
      `Expected 4 rounded corners on Pulpotec chamber for "${act}"`
    );
    assert.ok(!svg.includes("#B45309"), `Pulpotec should no longer use amber stroke for "${act}"`);
    assert.ok(svg.includes("#6D28D9"), `Pulpotec should use deep purple stroke for "${act}"`);
    assert.ok(!svg.includes("<ellipse"), `Pulpotec should fill the pulp chamber path instead of an ellipse for "${act}"`);
  }

  // If root canals are explicitly treated/medicated/prepared, canalVisualState replaces residual pulp
  const withEndo = buildLiveToothPreviewProps({
    toothNum: "37",
    pendingActeText: "Pulpotec + Obturation canalaire",
    pendingCategory: "Soin dentaire",
  });
  const withEndoSvg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, withEndo));
  assert.ok(!withEndoSvg.includes('data-pulpotec-residual-pulp="true"'));
  assert.ok(withEndoSvg.includes('data-canal-state="obturation"'));
});

test("newer Obturation composite replaces older Obturation amalgame visually in both array orders", () => {
  const compositeNewer = {
    id: "nt-1769680000000-comp",
    patientId: "p1",
    toothNumber: ["47"],
    type: "Soin dentaire",
    acte_realise: "Obturation composite",
    description: "refaire l'amalgame tombé",
    date: "2026-01-29",
  };
  const amalgamOlder = {
    id: "nt-1768900000000-amal",
    patientId: "p1",
    toothNumber: ["47"],
    type: "Soin dentaire",
    acte_realise: "Obturation amalgame",
    description: "Deja traite par pulpotec",
    date: "2026-01-20",
  };

  for (const ordered of [
    [compositeNewer, amalgamOlder],
    [amalgamOlder, compositeNewer],
  ]) {
    const props = buildLiveToothPreviewProps({
      toothNum: "47",
      patientId: "p1",
      existingTreatments: ordered,
    });
    assert.equal(props.isDefinitiveFilled, true);
    assert.equal(props.isAmalgamFilled, false);
    assert.equal(props.isComplexComposite, false);
    assert.equal(props.isCustomMaterialFilled, false);
    assert.equal(hasAmalgamFillingTreatment(ordered), false);

    const svg = renderToStaticMarkup(React.createElement(AnatomicalToothSvg, props));
    assert.ok(svg.includes('data-definitive-filling="true"'));
    assert.ok(!svg.includes('fill="#18181B"'), "Black amalgam fill must disappear after composite replacement");
    assert.ok(svg.includes('stroke="#1D4ED8"'), "Composite blue filling stroke should render");
  }

  // DD/MM/YYYY date strings are handled identically
  assert.equal(
    hasAmalgamFillingTreatment([
      { acte_realise: "Obturation composite", date: "29/01/2026" },
      { acte_realise: "Obturation amalgame", date: "20/01/2026" },
    ]),
    false
  );

  // Reverse direction: newer amalgam replaces older composite
  assert.equal(
    hasAmalgamFillingTreatment([
      { acte_realise: "Obturation composite", date: "2026-01-20" },
      { acte_realise: "Obturation amalgame", date: "2026-01-29" },
    ]),
    true
  );

  // Pending live preview composite overrides existing saved amalgam immediately
  const liveProps = buildLiveToothPreviewProps({
    toothNum: "47",
    patientId: "p1",
    existingTreatments: [amalgamOlder],
    pendingActeText: "Obturation composite",
    pendingCategory: "Soin dentaire",
  });
  assert.equal(liveProps.isDefinitiveFilled, true);
  assert.equal(liveProps.isAmalgamFilled, false);

  // Newer complex composite or custom material also replaces older amalgam
  const complexAfterAmalgam = buildLiveToothPreviewProps({
    toothNum: "47",
    patientId: "p1",
    existingTreatments: [
      amalgamOlder,
      {
        id: "nt-1769680000001-cc",
        patientId: "p1",
        toothNumber: ["47"],
        type: "Soin dentaire",
        acte_realise: "Reconstitution par composite complexe",
        date: "2026-01-29",
      },
    ],
  });
  assert.equal(complexAfterAmalgam.isComplexComposite, true);
  assert.equal(complexAfterAmalgam.isAmalgamFilled, false);

  const customAfterAmalgam = buildLiveToothPreviewProps({
    toothNum: "47",
    patientId: "p1",
    existingTreatments: [
      amalgamOlder,
      {
        id: "nt-1769680000002-cvi",
        patientId: "p1",
        toothNumber: ["47"],
        type: "Soin dentaire",
        acte_realise: "Obturation : CVI",
        date: "2026-01-29",
      },
    ],
  });
  assert.equal(customAfterAmalgam.isCustomMaterialFilled, true);
  assert.equal(customAfterAmalgam.isAmalgamFilled, false);
});


