import test from "node:test";
import assert from "node:assert/strict";
import {
  getActShapeToothProps,
  isTenonStandaloneOptionIcon,
  isInlayCoreStandaloneOptionIcon,
} from "./actShapeToothProps";

test("Reconstitution corono-radiculaire avec tenon and legacy tenon variants share standalone post icon props", () => {
  const unified = getActShapeToothProps(
    "Reconstitution corono-radiculaire avec tenon"
  );
  const fibre = getActShapeToothProps("Reconstitution avec tenon fibré");
  const metal = getActShapeToothProps("Reconstitution avec tenon métallique");
  const prep = getActShapeToothProps("Préparation et prise d'empreinte");

  assert.deepEqual(unified, {
    isDefinitiveFilled: true,
    isAccessCavity: true,
    isTenonPost: true,
    cropPart: "full",
  });
  assert.deepEqual(unified, fibre);
  assert.deepEqual(unified, metal);
  assert.equal(isTenonStandaloneOptionIcon(unified), true);
  assert.deepEqual(prep, {
    isPreparedCrown: true,
    hasTreatments: true,
    cropPart: "crown",
  });
});

test("Reconstitution par composite complexe has distinct props from standard Obturation composite", () => {
  const complex = getActShapeToothProps("Reconstitution par composite complexe");
  const simple = getActShapeToothProps("Obturation composite");
  const facette = getActShapeToothProps("Facette composite");

  assert.deepEqual(complex, {
    isDefinitiveFilled: true,
    isComplexComposite: true,
    cropPart: "crown",
  });
  assert.deepEqual(simple, {
    isDefinitiveFilled: true,
    cropPart: "crown",
  });
  const autre = getActShapeToothProps("Autre matériau d'obturation");
  const cvi = getActShapeToothProps("Obturation : CVI");
  assert.deepEqual(autre, {
    isDefinitiveFilled: true,
    isCustomMaterialFilled: true,
    cropPart: "crown",
  });
  assert.deepEqual(cvi, autre);
  assert.equal(isTenonStandaloneOptionIcon(complex), false);
  assert.equal(isTenonStandaloneOptionIcon(simple), false);
  assert.notDeepEqual(complex, simple);
  assert.equal(facette, null);

  assert.deepEqual(getActShapeToothProps("Médication canalaire"), {
    isCanalsMedicated: true,
    isAccessCavity: true,
    cropPart: "root",
  });
  assert.deepEqual(getActShapeToothProps("Désobturation canalaire"), {
    isCanalsPrepared: true,
    isAccessCavity: true,
    cropPart: "full",
  });
  assert.deepEqual(getActShapeToothProps("Desobturation"), {
    isCanalsPrepared: true,
    isAccessCavity: true,
    cropPart: "full",
  });
  assert.equal(getActShapeToothProps("Retrait d'instrument"), null);
  assert.equal(getActShapeToothProps("Bypass"), null);

  assert.deepEqual(getActShapeToothProps("Onlay"), {
    isOnlay: true,
    cropPart: "crown",
  });
  assert.deepEqual(getActShapeToothProps("Overlay"), {
    isOverlay: true,
    cropPart: "crown",
  });
  const inlayCore = getActShapeToothProps("Inlay-core / Faux moignon");
  assert.deepEqual(inlayCore, {
    isInlayCore: true,
    cropPart: "full",
  });
  assert.equal(isInlayCoreStandaloneOptionIcon(inlayCore), true);
  assert.deepEqual(getActShapeToothProps("Inlay core"), inlayCore);
  assert.deepEqual(getActShapeToothProps("Faux moignon"), inlayCore);
  assert.equal(getActShapeToothProps("Rescellement de couronne"), null);
  assert.equal(getActShapeToothProps("Coiffage pulpaire direct"), null);
  assert.equal(getActShapeToothProps("Coiffage pulpaire indirect"), null);
});

