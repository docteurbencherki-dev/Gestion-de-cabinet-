import test from "node:test";
import assert from "node:assert/strict";
import {
  TOOTH_SHAPES,
  getToothMorphology,
  buildChamberAccessPath,
  getPulpChamberMaxHalfWidth,
} from "./anatomicalToothShapes";
import {
  getCrownOuterPerimeterPath,
  buildPreparedCrownPaths,
  buildComplexCompositePaths,
  buildOnlayPaths,
  buildOverlayPaths,
} from "./toothSvgPaths";

const ALL_ADULT_TEETH = [
  "18", "17", "16", "15", "14", "13", "12", "11",
  "21", "22", "23", "24", "25", "26", "27", "28",
  "48", "47", "46", "45", "44", "43", "42", "41",
  "31", "32", "33", "34", "35", "36", "37", "38",
];

const ALL_PRIMARY_TEETH = [
  "55", "54", "53", "52", "51",
  "61", "62", "63", "64", "65",
  "85", "84", "83", "82", "81",
  "71", "72", "73", "74", "75",
];

test("every adult and primary tooth maps to a complete textbook anatomical morphology", () => {
  for (const toothNum of [...ALL_ADULT_TEETH, ...ALL_PRIMARY_TEETH]) {
    const morph = getToothMorphology(toothNum);
    const spec = TOOTH_SHAPES[morph];
    assert.ok(spec, `Missing spec for tooth ${toothNum} (${morph})`);
    assert.ok(spec.tightWidth > 20 && spec.tightWidth <= 60, `Bad tightWidth for ${toothNum}`);
    assert.ok(spec.roots.length >= 1, `Missing roots for ${toothNum}`);
    assert.ok(spec.rootCanals.length >= 1, `Missing rootCanals for ${toothNum}`);
    assert.ok(spec.dentinCore.trim().endsWith("Z"), `dentinCore must be closed for ${toothNum}`);
    assert.ok(spec.dentinTubules.length >= 2, `Missing dentinTubules for ${toothNum}`);
    assert.ok(spec.pulpChamber.trim().endsWith("Z"), `pulpChamber must be closed for ${toothNum}`);
    assert.ok(spec.pulpFilaments.length >= 2, `Missing pulpFilaments for ${toothNum}`);
    assert.ok(spec.apicalVessels.length >= 2, `Missing apicalVessels for ${toothNum}`);
    assert.ok(spec.absentOutline.trim().endsWith("Z"), `absentOutline must be closed for ${toothNum}`);
  }
});

test("upper 1st premolar is bifurcated and upper/lower 1st vs 2nd vs 3rd molars have distinct morphologies", () => {
  assert.equal(getToothMorphology("14"), "premolar_bifid");
  assert.equal(getToothMorphology("24"), "premolar_bifid");
  const p14 = TOOTH_SHAPES[getToothMorphology("14")];
  assert.equal(p14.rootCanals.length + (p14.backRootCanals?.length ?? 0), 2);
  assert.ok(p14.backRoots?.length);
  assert.ok(p14.backPulpCanal);

  assert.equal(getToothMorphology("16"), "molar_upper");
  assert.equal(getToothMorphology("17"), "molar_upper_second");
  assert.equal(getToothMorphology("18"), "molar_upper_wisdom");
  assert.ok(TOOTH_SHAPES.molar_upper.backRoots?.length);
  assert.ok(TOOTH_SHAPES.molar_upper.backPulpCanal);
  assert.ok(TOOTH_SHAPES.molar_upper_second.backRoots?.length);
  assert.ok(TOOTH_SHAPES.molar_upper_second.backPulpCanal);

  assert.equal(getToothMorphology("46"), "molar_lower");
  assert.equal(getToothMorphology("47"), "molar_lower_second");
  assert.equal(getToothMorphology("48"), "molar_lower_wisdom");
  assert.ok(TOOTH_SHAPES.molar_lower.tightWidth > TOOTH_SHAPES.molar_lower_second.tightWidth);
  assert.ok(TOOTH_SHAPES.molar_lower_second.tightWidth > TOOTH_SHAPES.molar_lower_wisdom.tightWidth);
});

test("every crown path stays compatible with toothSvgPaths parsers", () => {
  for (const [morph, spec] of Object.entries(TOOTH_SHAPES)) {
    const perimeter = getCrownOuterPerimeterPath(spec.crown);
    assert.ok(perimeter.startsWith("M "), `Bad perimeter start for ${morph}`);
    assert.ok(!perimeter.endsWith("Z"), `Perimeter should not end with Z for ${morph}`);

    const prep = buildPreparedCrownPaths(
      spec.crown,
      spec.occlusalY,
      morph.startsWith("incisor") || morph.startsWith("canine")
    );
    assert.ok(prep.stumpPath.endsWith("Z"), `Bad stumpPath for ${morph}`);

    const complex = buildComplexCompositePaths(
      spec.crown,
      spec.tightX,
      spec.tightWidth,
      spec.occlusalY
    );
    const onlay = buildOnlayPaths(spec.crown, spec.tightX, spec.tightWidth, spec.occlusalY);
    const overlay = buildOverlayPaths(spec.crown, spec.tightX, spec.tightWidth, spec.occlusalY);
    assert.ok(complex.fillPath.endsWith("Z"), `Bad complex path for ${morph}`);
    assert.ok(onlay.fillPath.endsWith("Z"), `Bad onlay path for ${morph}`);
    assert.ok(overlay.fillPath.endsWith("Z"), `Bad overlay path for ${morph}`);
  }
});

test("buildChamberAccessPath follows curved pulp chamber contours without straight L wall cuts", () => {
  for (const [morph, spec] of Object.entries(TOOTH_SHAPES)) {
    const isMultiCanal = spec.rootCanals.length > 1 || Boolean(spec.backRootCanals?.length);
    const closed = buildChamberAccessPath({
      spec,
      topY: 112,
      topHalfW: spec.accessHalfWidth,
      floorY: spec.pulpFloorY,
      isMultiCanal,
      closePath: true,
    });
    const open = buildChamberAccessPath({
      spec,
      topY: 112,
      topHalfW: spec.accessHalfWidth,
      floorY: spec.pulpFloorY,
      isMultiCanal,
      closePath: false,
    });
    assert.ok(closed.startsWith("M "), `Bad start for ${morph}`);
    assert.ok(closed.endsWith("Z"), `Closed access path must end with Z for ${morph}`);
    assert.ok(!open.endsWith("Z"), `Open wall path must not end with Z for ${morph}`);
    assert.ok(closed.includes(" C "), `Access path must use cubic Bezier curves for ${morph}`);
    assert.ok(closed.includes(" Q "), `Access path must use curved floor arch for ${morph}`);
    assert.ok(!closed.includes(" L "), `Access path must not use straight L segments for ${morph}`);
    const cCount = (closed.match(/ C /g) || []).length;
    assert.equal(cCount, 2, `Expected 1 continuous side wall curve per side for ${morph}, got ${cCount}`);
  }
});

test("every tooth keeps coronalFloorY clearly separated above the pulp chamber roof and horns", () => {
  for (const [morph, spec] of Object.entries(TOOTH_SHAPES)) {
    const nums = spec.pulpChamber.match(/-?\d*\.?\d+/g)?.map(Number) || [];
    const cmds = spec.pulpChamber.match(/[MLCQZ]/gi) || [];
    let cx = nums[0];
    let cy = nums[1];
    let idx = 2;
    let pulpMaxY = -Infinity;
    for (let ci = 1; ci < cmds.length && idx < nums.length; ci++) {
      const cmd = cmds[ci].toUpperCase();
      if (cmd === "C" && idx + 5 < nums.length) {
        const [, y1, , y2, x3, y3] = nums.slice(idx, idx + 6);
        idx += 6;
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          const u = 1 - t;
          const y = u * u * u * cy + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
          if (y > pulpMaxY) pulpMaxY = y;
        }
        cx = x3;
        cy = y3;
      } else if (cmd === "L" && idx + 1 < nums.length) {
        cx = nums[idx];
        cy = nums[idx + 1];
        idx += 2;
      } else if (cmd === "Z") {
        break;
      }
    }
    const gap = +(spec.coronalFloorY - pulpMaxY).toFixed(2);
    assert.ok(
      gap >= 4.0,
      `Expected coronalFloorY clearance >= 4.0 above pulpChamber for ${morph} (got gap=${gap}, coronal=${spec.coronalFloorY}, pulpMaxY=${pulpMaxY.toFixed(2)})`
    );
    assert.ok(
      spec.occlusalY - spec.coronalFloorY >= 14.0,
      `Expected adequate composite filling height for ${morph} (got ${spec.occlusalY - spec.coronalFloorY})`
    );
  }
});

test("multi-canal molar access path covers the full lateral width of the pulp chamber", () => {
  const molarMorphs = [
    "molar_upper",
    "molar_upper_second",
    "molar_upper_wisdom",
    "molar_lower",
    "molar_lower_second",
    "molar_lower_wisdom",
    "molar_primary_upper",
    "molar_primary_lower",
  ] as const;
  for (const morph of molarMorphs) {
    const spec = TOOTH_SHAPES[morph];
    const chamberHW = getPulpChamberMaxHalfWidth(spec.pulpChamber, 32, spec.pulpFloorY);
    const accessPath = buildChamberAccessPath({
      spec,
      topY: 112,
      topHalfW: spec.accessHalfWidth,
      floorY: spec.pulpFloorY,
      isMultiCanal: true,
      closePath: true,
    });
    const mMatch = accessPath.match(/^M\s+([-+]?\d*\.?\d+)\s+[-+]?\d*\.?\d+/);
    assert.ok(mMatch, `Could not parse M start x for ${morph}`);
    const leftTopX = parseFloat(mMatch[1]);
    const accessTopHalfW = 32 - leftTopX;
    assert.ok(
      accessTopHalfW >= chamberHW,
      `Expected molar access top half-width >= pulp chamber half-width for ${morph} (got ${accessTopHalfW.toFixed(2)} < ${chamberHW.toFixed(2)})`
    );
    const baseMatch = accessPath.match(/,\s*([-+]?\d*\.?\d+)\s+[-+]?\d*\.?\d+\s+Q\s+/);
    assert.ok(baseMatch, `Could not parse base wall x for ${morph}`);
    const leftBaseX = parseFloat(baseMatch[1]);
    const accessBaseHalfW = 32 - leftBaseX;
    assert.ok(
      accessBaseHalfW >= chamberHW,
      `Expected molar access base half-width >= pulp chamber half-width for ${morph} (got ${accessBaseHalfW.toFixed(2)} < ${chamberHW.toFixed(2)})`
    );
  }
});

