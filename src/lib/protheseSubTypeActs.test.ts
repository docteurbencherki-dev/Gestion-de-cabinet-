import test from "node:test";
import assert from "node:assert/strict";
import {
  PROTHESE_PARTIELLE_MAIN_ACTS,
  PROTHESE_PARTIELLE_FOLLOWUP_ACTS,
  PROTHESE_PARTIELLE_ALL_ACTS,
  BRIDGE_MAIN_ACTS,
  BRIDGE_FOLLOWUP_ACTS,
  BRIDGE_ALL_ACTS,
  isProthesePartielleModalContext,
  isBridgeModalContext,
} from "./protheseSubTypeActs";

test("PROTHESE_PARTIELLE_ALL_ACTS only contains partial denture steps and acts", () => {
  assert.ok(PROTHESE_PARTIELLE_MAIN_ACTS.length >= 5);
  assert.ok(PROTHESE_PARTIELLE_FOLLOWUP_ACTS.length >= 4);
  assert.equal(
    PROTHESE_PARTIELLE_ALL_ACTS.length,
    PROTHESE_PARTIELLE_MAIN_ACTS.length + PROTHESE_PARTIELLE_FOLLOWUP_ACTS.length
  );

  for (const act of PROTHESE_PARTIELLE_ALL_ACTS) {
    assert.equal(act.category, "Prothèse");
    assert.equal(
      /implant|bridge|\bpac\b|totale|couronne/i.test(act.name),
      false,
      `Unexpected unrelated act in Prothèse partielle: ${act.name}`
    );
    assert.equal(
      /partielle|pap|stellite|valplast/i.test(act.name),
      true,
      `Act should clearly belong to Prothèse partielle: ${act.name}`
    );
  }
});

test("BRIDGE_ALL_ACTS only contains bridge steps and acts", () => {
  assert.ok(BRIDGE_MAIN_ACTS.length >= 5);
  assert.ok(BRIDGE_FOLLOWUP_ACTS.length >= 4);
  assert.equal(
    BRIDGE_ALL_ACTS.length,
    BRIDGE_MAIN_ACTS.length + BRIDGE_FOLLOWUP_ACTS.length
  );

  for (const act of BRIDGE_ALL_ACTS) {
    assert.equal(act.category, "Prothèse");
    assert.equal(
      /implant|amovible|partielle|\bpap\b|\bpac\b|totale|stellite/i.test(act.name),
      false,
      `Unexpected unrelated act in Bridge: ${act.name}`
    );
    assert.equal(
      /bridge/i.test(act.name),
      true,
      `Act should clearly classify as Bridge: ${act.name}`
    );
  }
});

test("isProthesePartielleModalContext and isBridgeModalContext detect sub-types without cross-leakage", () => {
  assert.equal(
    isProthesePartielleModalContext({
      category: "Prothèse",
      specialtySubType: "Prothèse partielle",
    }),
    true
  );
  assert.equal(
    isBridgeModalContext({
      category: "Prothèse",
      specialtySubType: "Prothèse partielle",
    }),
    false
  );

  assert.equal(
    isBridgeModalContext({
      category: "Prothèse",
      specialtySubType: "Bridge",
    }),
    true
  );
  assert.equal(
    isProthesePartielleModalContext({
      category: "Prothèse",
      specialtySubType: "Bridge",
    }),
    false
  );

  assert.equal(
    isProthesePartielleModalContext({
      category: "Prothèse",
      initialTreatment: { type: "Prothèse", acte_realise: "Prothèse partielle sur stellite" },
    }),
    true
  );
  assert.equal(
    isBridgeModalContext({
      category: "Prothèse",
      initialTreatment: { type: "Prothèse", acte_realise: "Bridge zircone" },
    }),
    true
  );
  assert.equal(
    isBridgeModalContext({
      category: "Prothèse",
      initialTreatment: { type: "Prothèse", acte_realise: "Couronne sur implant" },
    }),
    false
  );
});
