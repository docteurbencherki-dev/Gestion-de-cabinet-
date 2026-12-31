import test from "node:test";
import assert from "node:assert/strict";
import {
  applyInitialToothSelection,
  closeOdontogramDetails,
  getOdontogramDetailMode,
  recordToothTreatmentSelection,
  switchToAllTeethDetails,
  type OdontogramDetailState,
} from "./odontogramDetailState";

const initialState: OdontogramDetailState = {
  selectedTooth: null,
  showAllDetails: false,
  restoredOdontogramTooth: null,
  restoredOdontogramToothSeq: 0,
  lastAppliedInitialKey: null,
};

test("recording a tooth treatment opens single-tooth details, then clicking Tous les dents switches immediately to all_teeth", () => {
  const afterSave = recordToothTreatmentSelection(initialState, ["24"]);
  assert.equal(getOdontogramDetailMode(afterSave), "single_tooth");
  assert.equal(afterSave.selectedTooth, "24");
  assert.equal(afterSave.showAllDetails, false);

  const afterAllTeeth = switchToAllTeethDetails(afterSave);
  assert.equal(getOdontogramDetailMode(afterAllTeeth), "all_teeth");
  assert.equal(afterAllTeeth.selectedTooth, null);
  assert.equal(afterAllTeeth.showAllDetails, true);
  assert.equal(afterAllTeeth.restoredOdontogramTooth, null);
});

test("re-evaluating initialSelectedTooth with the same seq does not override switching to all_teeth", () => {
  const afterSave = recordToothTreatmentSelection(initialState, ["16"]);
  const afterAllTeeth = switchToAllTeethDetails({
    ...afterSave,
    restoredOdontogramTooth: "16",
  });

  // Even if initialSelectedTooth/Seq props still reflect the previous save,
  // applyInitialToothSelection must be idempotent for the same key.
  const afterReRender = applyInitialToothSelection(
    afterAllTeeth,
    afterSave.restoredOdontogramTooth,
    afterSave.restoredOdontogramToothSeq
  );
  assert.equal(getOdontogramDetailMode(afterReRender), "all_teeth");
  assert.equal(afterReRender.selectedTooth, null);
  assert.equal(afterReRender.showAllDetails, true);
});

test("closing details returns to arch and recording a new tooth treatment opens the new tooth", () => {
  const afterSave1 = recordToothTreatmentSelection(initialState, ["24"]);
  const afterClose = closeOdontogramDetails(afterSave1);
  assert.equal(getOdontogramDetailMode(afterClose), "arch");

  const afterSave2 = recordToothTreatmentSelection(afterClose, ["36"]);
  assert.equal(getOdontogramDetailMode(afterSave2), "single_tooth");
  assert.equal(afterSave2.selectedTooth, "36");
  assert.equal(afterSave2.restoredOdontogramToothSeq, 2);
});
