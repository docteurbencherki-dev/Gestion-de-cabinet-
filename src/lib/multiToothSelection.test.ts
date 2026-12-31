import test from "node:test";
import assert from "node:assert/strict";
import {
  canSelectToothInMultiMode,
  toggleMultiSelectedTooth,
  resolveMultiToothStackAfterSave,
  resolveMultiToothStackAfterDismiss,
  formatMultiToothCountLabel,
} from "./multiToothSelection";

test("canSelectToothInMultiMode excludes total prosthesis, implant, and absent teeth", () => {
  assert.equal(
    canSelectToothInMultiMode({
      isTotalProtheseArch: false,
      isImplantTooth: false,
      isAbsent: false,
    }),
    true
  );
  assert.equal(
    canSelectToothInMultiMode({
      isTotalProtheseArch: true,
      isImplantTooth: false,
      isAbsent: false,
    }),
    false
  );
  assert.equal(
    canSelectToothInMultiMode({
      isTotalProtheseArch: false,
      isImplantTooth: true,
      isAbsent: false,
    }),
    false
  );
  assert.equal(
    canSelectToothInMultiMode({
      isTotalProtheseArch: false,
      isImplantTooth: false,
      isAbsent: true,
    }),
    false
  );
});

test("toggleMultiSelectedTooth adds, removes, trims, and preserves click order", () => {
  let list: string[] = [];
  list = toggleMultiSelectedTooth(list, "27");
  list = toggleMultiSelectedTooth(list, "14");
  list = toggleMultiSelectedTooth(list, " 36 ");
  assert.deepEqual(list, ["27", "14", "36"]);

  list = toggleMultiSelectedTooth(list, "14");
  assert.deepEqual(list, ["27", "36"]);

  list = toggleMultiSelectedTooth(list, "");
  assert.deepEqual(list, ["27", "36"]);
});

test("resolveMultiToothStackAfterSave advances downward, wraps upward, and detects completion", () => {
  const teeth = ["27", "26", "14"];

  const step1 = resolveMultiToothStackAfterSave(teeth, [], "26");
  assert.deepEqual(step1, {
    savedTeeth: ["26"],
    nextUnsavedTooth: "14",
    allSaved: false,
  });

  const step2 = resolveMultiToothStackAfterSave(teeth, step1.savedTeeth, "14");
  assert.deepEqual(step2, {
    savedTeeth: ["26", "14"],
    nextUnsavedTooth: "27",
    allSaved: false,
  });

  // Duplicate save is idempotent and does not duplicate savedTeeth
  const dup = resolveMultiToothStackAfterSave(teeth, step2.savedTeeth, "14");
  assert.deepEqual(dup, {
    savedTeeth: ["26", "14"],
    nextUnsavedTooth: "27",
    allSaved: false,
  });

  const step3 = resolveMultiToothStackAfterSave(teeth, step2.savedTeeth, "27");
  assert.deepEqual(step3, {
    savedTeeth: ["26", "14", "27"],
    nextUnsavedTooth: null,
    allSaved: true,
  });
});

test("resolveMultiToothStackAfterDismiss keeps open while unsaved teeth remain and closes otherwise", () => {
  const r1 = resolveMultiToothStackAfterDismiss(["27", "26", "14"], ["27"], "26");
  assert.deepEqual(r1, {
    teeth: ["27", "14"],
    savedTeeth: ["27"],
    shouldClose: false,
  });

  const r2 = resolveMultiToothStackAfterDismiss(r1.teeth, r1.savedTeeth, "14");
  assert.deepEqual(r2, {
    teeth: ["27"],
    savedTeeth: ["27"],
    shouldClose: true,
  });

  const r3 = resolveMultiToothStackAfterDismiss(["27"], [], "27");
  assert.deepEqual(r3, {
    teeth: [],
    savedTeeth: [],
    shouldClose: true,
  });
});

test("formatMultiToothCountLabel formats French singular and plural counts", () => {
  assert.equal(formatMultiToothCountLabel(0), "0 dent");
  assert.equal(formatMultiToothCountLabel(1), "1 dent");
  assert.equal(formatMultiToothCountLabel(2), "2 dents");
  assert.equal(formatMultiToothCountLabel(5), "5 dents");
});
