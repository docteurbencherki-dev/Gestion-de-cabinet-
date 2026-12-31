import test from "node:test";
import assert from "node:assert/strict";
import { Treatment } from "../types";
import {
  findActSiblingTreatments,
  isValidFdiToothNumber,
  resolveActSharedGroupId,
  computeToothStatesAfterMove,
} from "./actToothSync";

function makeTx(overrides: Partial<Treatment> & { id: string }): Treatment {
  return {
    patientId: "p1",
    date: "2026-12-30T10:00:00.000Z",
    type: "Soin dentaire",
    acte_realise: "Soin",
    price: 0,
    paid: 0,
    toothNumber: ["12"],
    ...overrides,
  };
}

test("findActSiblingTreatments finds all sessions sharing the same groupId even when editing to a new tooth", () => {
  const s1 = makeTx({ id: "s1", groupId: "g-endo", toothNumber: ["12"], paid: 0 });
  const s2 = makeTx({ id: "s2", groupId: "g-endo", toothNumber: ["12"], paid: 500 });
  const v1 = makeTx({ id: "v1", groupId: "g-endo", toothNumber: ["12"], isVersement: true, paid: 1000 });
  const otherActSameTooth = makeTx({ id: "o1", groupId: "g-other", toothNumber: ["12"] });
  const otherActDestTooth = makeTx({ id: "o2", groupId: "g-13", toothNumber: ["13"], paid: 3000 });
  const otherPatient = makeTx({ id: "p2-s1", patientId: "p2", groupId: "g-endo", toothNumber: ["12"] });

  const siblings = findActSiblingTreatments({
    sourceTreatment: s1,
    allTreatments: [s1, s2, v1, otherActSameTooth, otherActDestTooth, otherPatient],
    patientId: "p1",
  });

  assert.deepEqual(
    siblings.map((t) => t.id),
    ["s2", "v1"]
  );
});

test("findActSiblingTreatments reunites previously split sessions sharing the same non-rx groupId", () => {
  const s1 = makeTx({ id: "s1", groupId: "g-split", toothNumber: ["13"] });
  const s2 = makeTx({ id: "s2", groupId: "g-split", toothNumber: ["12"] });
  const unrelated = makeTx({ id: "u1", groupId: "g-other", toothNumber: ["12"] });

  const siblings = findActSiblingTreatments({
    sourceTreatment: s1,
    allTreatments: [s1, s2, unrelated],
    patientId: "p1",
  });

  assert.deepEqual(siblings.map((t) => t.id), ["s2"]);
});

test("findActSiblingTreatments matches legacy ungrouped sessions on the same tooth and linked versements", () => {
  const s1 = makeTx({ id: "s1", toothNumber: ["12"] });
  const s2 = makeTx({ id: "s2", toothNumber: ["12"] });
  const v1 = makeTx({ id: "v1", groupId: "s1", toothNumber: ["12"], isVersement: true });
  const groupedSameTooth = makeTx({ id: "g1", groupId: "grp-x", toothNumber: ["12"] });
  const legacyOtherTooth = makeTx({ id: "s3", toothNumber: ["13"] });

  const siblings = findActSiblingTreatments({
    sourceTreatment: s1,
    allTreatments: [s1, s2, v1, groupedSameTooth, legacyOtherTooth],
    patientId: "p1",
  });

  assert.deepEqual(siblings.map((t) => t.id), ["s2", "v1"]);
});

test("findActSiblingTreatments restricts rx_ groupId matches to the same tooth", () => {
  const s1 = makeTx({ id: "s1", groupId: "rx_123", toothNumber: ["12"] });
  const sameTooth = makeTx({ id: "s2", groupId: "rx_123", toothNumber: ["12"] });
  const differentTooth = makeTx({ id: "s3", groupId: "rx_123", toothNumber: ["24"] });

  const siblings = findActSiblingTreatments({
    sourceTreatment: s1,
    allTreatments: [s1, sameTooth, differentTooth],
    patientId: "p1",
  });

  assert.deepEqual(siblings.map((t) => t.id), ["s2"]);
});

test("resolveActSharedGroupId preserves existing act groupId instead of merging into destination tooth", () => {
  const s1 = makeTx({ id: "s1", groupId: "g-endo", toothNumber: ["12"] });
  const s2 = makeTx({ id: "s2", groupId: "g-endo", toothNumber: ["12"] });
  assert.equal(resolveActSharedGroupId(s1, [s2], "fallback-1"), "g-endo");

  const legacy1 = makeTx({ id: "l1", toothNumber: ["12"] });
  const legacy2 = makeTx({ id: "l2", toothNumber: ["12"] });
  assert.equal(resolveActSharedGroupId(legacy1, [legacy2], "fallback-2"), "fallback-2");
});

test("isValidFdiToothNumber accepts adult and deciduous FDI numbers only", () => {
  assert.equal(isValidFdiToothNumber("12"), true);
  assert.equal(isValidFdiToothNumber("48"), true);
  assert.equal(isValidFdiToothNumber("55"), true);
  assert.equal(isValidFdiToothNumber("85"), true);
  assert.equal(isValidFdiToothNumber("19"), false);
  assert.equal(isValidFdiToothNumber("56"), false);
  assert.equal(isValidFdiToothNumber("0"), false);
  assert.equal(isValidFdiToothNumber("abc"), false);
});

test("computeToothStatesAfterMove transfers termine status only when old tooth becomes empty", () => {
  const moved = computeToothStatesAfterMove({ "12": "termine" }, "12", "13", false);
  assert.equal(moved.changed, true);
  assert.deepEqual(moved.nextStates, { "13": "termine" });

  const stillHasOthers = computeToothStatesAfterMove({ "12": "termine" }, "12", "13", true);
  assert.equal(stillHasOthers.changed, false);
  assert.deepEqual(stillHasOthers.nextStates, { "12": "termine" });

  const preservesDestStatus = computeToothStatesAfterMove(
    { "12": "termine", "13": "absent" },
    "12",
    "13",
    false
  );
  assert.equal(preservesDestStatus.changed, true);
  assert.deepEqual(preservesDestStatus.nextStates, { "13": "absent" });
});
