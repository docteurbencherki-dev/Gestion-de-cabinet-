import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveExplicitClinicalCategory,
  resolveModalActCategory,
} from "./quickActsConfig";
import {
  isOdfClinicalTreatment,
  isOrthodontieTreatment,
  isProtheseClinicalTreatment,
  isSoinTreatment,
} from "../logic";

test("resolveModalActCategory keeps Soin dentaire when typing bridge, odf, or implant inside Soin dentaire", () => {
  assert.equal(
    resolveModalActCategory({
      selectedBox: "Soin dentaire",
      customSectionCategoryOverride: "Soin dentaire",
      acteRealise: "composite sur bridge",
    }),
    "Soin dentaire"
  );

  assert.equal(
    resolveModalActCategory({
      selectedBox: "Soin dentaire",
      customSectionCategoryOverride: "Soin dentaire",
      acteRealise: "soin odf",
    }),
    "Soin dentaire"
  );

  assert.equal(
    resolveModalActCategory({
      selectedBox: "Soin dentaire",
      acteRealise: "composite sur implant",
    }),
    "Soin dentaire"
  );
});

test("resolveModalActCategory preserves explicit specialty boxes and locked specialties across any typed keywords", () => {
  assert.equal(
    resolveModalActCategory({
      isLockedSpecialty: true,
      category: "Parodontologie",
      selectedBox: "Parodontologie",
      acteRealise: "surfaçage autour d'un bridge odf",
    }),
    "Parodontologie"
  );

  assert.equal(
    resolveModalActCategory({
      isLockedSpecialty: true,
      category: "Esthétique",
      selectedBox: "Esthétique",
      acteRealise: "facette sur bridge",
    }),
    "Esthétique"
  );

  assert.equal(
    resolveModalActCategory({
      selectedBox: "Visite et urgence",
      customSectionCategoryOverride: "Visite",
      acteRealise: "contrôle bridge",
    }),
    "Visite"
  );

  assert.equal(
    resolveModalActCategory({
      selectedBox: "Visite et urgence",
      customSectionCategoryOverride: "Urgence",
      acteRealise: "douleur sur bridge",
    }),
    "Urgence"
  );

  assert.equal(
    resolveModalActCategory({
      selectedBox: "Chirurgie",
      customSectionCategoryOverride: "Chirurgie",
      acteRealise: "extraction racine sous bridge",
    }),
    "Chirurgie"
  );
});

test("resolveExplicitClinicalCategory preserves explicit treatment types on edit", () => {
  assert.equal(resolveExplicitClinicalCategory("Soin dentaire"), "Soin dentaire");
  assert.equal(resolveExplicitClinicalCategory("Parodontologie"), "Parodontologie");
  assert.equal(resolveExplicitClinicalCategory("Bridge"), "Prothèse");
  assert.equal(resolveExplicitClinicalCategory(""), null);
});

test("explicit Soin dentaire acts with bridge or odf keywords do not leak into Prothèse or ODF", () => {
  const soinWithBridge = {
    type: "Soin dentaire",
    acte_realise: "composite sur bridge",
  };
  const soinWithOdf = {
    type: "Soin dentaire",
    acte_realise: "composite odf",
  };
  const paroWithBridge = {
    type: "Parodontologie",
    acte_realise: "détartrage autour d'un bridge et odf",
  };

  assert.equal(isSoinTreatment(soinWithBridge), true);
  assert.equal(isProtheseClinicalTreatment(soinWithBridge), false);
  assert.equal(isOdfClinicalTreatment(soinWithBridge), false);
  assert.equal(isOrthodontieTreatment(soinWithBridge), false);

  assert.equal(isSoinTreatment(soinWithOdf), true);
  assert.equal(isOdfClinicalTreatment(soinWithOdf), false);
  assert.equal(isOrthodontieTreatment(soinWithOdf), false);

  assert.equal(isProtheseClinicalTreatment(paroWithBridge), false);
  assert.equal(isOdfClinicalTreatment(paroWithBridge), false);
});
