import test from "node:test";
import assert from "node:assert/strict";
import {
  getCrownOuterPerimeterPath,
  buildComplexCompositePaths,
  buildOnlayPaths,
  buildOverlayPaths,
  getCoiffageBaseBand,
  getPulpChamberRoofY,
  buildPulpotecRoundedPath,
} from "./toothSvgPaths";
import { TOOTH_SHAPES } from "./anatomicalToothShapes";

test("getCrownOuterPerimeterPath removes the cervical curve and closing Z", () => {
  const molarCrown =
    "M 9.5 58 C 14 53, 50 53, 54.5 58 C 58 70, 57.5 88, 54 98.5 C 51.5 104, 43.5 105, 37.5 102 C 34 100.2, 30 100.2, 26.5 102 C 20.5 105, 12.5 104, 10 98.5 C 6.5 88, 6 70, 9.5 58 Z";

  const perimeter = getCrownOuterPerimeterPath(molarCrown);
  assert.ok(perimeter.startsWith("M 54.5 58 C 58 70"));
  assert.ok(!perimeter.includes("C 14 53, 50 53, 54.5 58"));
  assert.ok(!perimeter.endsWith("Z"));
  assert.ok(perimeter.endsWith("9.5 58"));
});

test("getCrownOuterPerimeterPath handles incisor and premolar crown paths", () => {
  const incisorCrown =
    "M 17.5 57.5 C 23 50.5, 41 50.5, 46.5 57.5 C 49.5 67, 51.5 81, 51.5 96.5 C 51.5 101.5, 50.2 104, 46.8 104.5 C 39 105.2, 26 105, 19.5 103.8 C 14 102.5, 12 97.5, 12 88 C 12 76, 14 66, 17.5 57.5 Z";
  const perimeter = getCrownOuterPerimeterPath(incisorCrown);
  assert.ok(perimeter.startsWith("M 46.5 57.5 C 49.5 67"));
  assert.ok(!perimeter.includes("23 50.5, 41 50.5"));
  assert.ok(!perimeter.endsWith("Z"));
});

test("getCoiffageBaseBand and baseFloorY anchor the dark pulp capping layer at the bottom of each restoration", () => {
  const directCoronal = getCoiffageBaseBand(78, "direct", "coronal");
  const indirectCoronal = getCoiffageBaseBand(78, "indirect", "coronal");
  assert.ok(directCoronal.y < 78);
  assert.ok(directCoronal.height > indirectCoronal.height);
  assert.equal(directCoronal.topY, +(directCoronal.y + directCoronal.height).toFixed(2));
  assert.equal(indirectCoronal.topY, +(indirectCoronal.y + indirectCoronal.height).toFixed(2));

  const molarCrown =
    "M 9.5 58 C 14 53, 50 53, 54.5 58 C 58 70, 57.5 88, 54 98.5 Z";
  const complex = buildComplexCompositePaths(molarCrown, 5.1, 53.8, 100.6);
  const onlay = buildOnlayPaths(molarCrown, 5.1, 53.8, 100.6);
  const overlay = buildOverlayPaths(molarCrown, 5.1, 53.8, 100.6);
  assert.ok(complex.baseFloorY > 58 && complex.baseFloorY < 100.6);
  assert.ok(onlay.baseFloorY > 58 && onlay.baseFloorY < 100.6);
  assert.ok(overlay.baseFloorY > 58 && overlay.baseFloorY < 100.6);
});

test("getPulpChamberRoofY returns the midline occlusal roof coordinate of the pulp chamber", () => {
  const lowerMolarRoof = getPulpChamberRoofY(TOOTH_SHAPES.molar_lower.pulpChamber);
  const upperMolarRoof = getPulpChamberRoofY(TOOTH_SHAPES.molar_upper.pulpChamber);
  const incisorRoof = getPulpChamberRoofY(TOOTH_SHAPES.incisor_wide.pulpChamber);
  const premolarRoof = getPulpChamberRoofY(TOOTH_SHAPES.premolar.pulpChamber);

  assert.ok(lowerMolarRoof !== null && lowerMolarRoof > 72 && lowerMolarRoof < 75);
  assert.ok(upperMolarRoof !== null && upperMolarRoof > 72 && upperMolarRoof < 75);
  assert.ok(incisorRoof !== null && Math.abs(incisorRoof - 77.8) < 0.2);
  assert.ok(premolarRoof !== null && premolarRoof > 77 && premolarRoof < 79);
  assert.ok(lowerMolarRoof < TOOTH_SHAPES.molar_lower.coronalFloorY);
  assert.ok(incisorRoof < TOOTH_SHAPES.incisor_wide.coronalFloorY);
});

test("buildPulpotecRoundedPath creates a closed rounded-corner chamber path for every tooth morphology", () => {
  for (const [morph, spec] of Object.entries(TOOTH_SHAPES)) {
    const bottomY = spec.pulpFloorY - 0.8;
    const topY = spec.pulpFloorY + 11.0;
    const path = buildPulpotecRoundedPath(spec.pulpChamber, bottomY, topY, 3.2);
    assert.ok(path, `Expected rounded Pulpotec path for ${morph}`);
    assert.ok(path.startsWith("M "), `Path must start with M for ${morph}`);
    assert.ok(path.endsWith("Z"), `Path must be closed with Z for ${morph}`);
    const qCount = (path.match(/ Q /g) || []).length;
    assert.equal(qCount, 4, `Expected 4 rounded corner curves for ${morph}, got ${qCount}`);
  }
});


