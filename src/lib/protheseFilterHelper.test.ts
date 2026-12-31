import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyProtheseSubCategory,
  countPatientsByProtheseSubFilter,
  hasPatientProtheseSubFilter,
  matchesProtheseSubFilter,
} from "./protheseFilterHelper";

test("classifyProtheseSubCategory separates totale, partielle, bridge, and implant cleanly", () => {
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Empreinte primaire",
      toothNumber: ["Haut", "&", "Bas"],
    }),
    "totale"
  );
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Empreinte primaire (PAP)",
      description: "Prothèse partielle",
    }),
    "partielle"
  );
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Prothèse partielle sur stellite",
    }),
    "partielle"
  );
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Bridge céramo-métallique 3 éléments (14-15-16)",
    }),
    "bridge"
  );
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Couronne zircone",
    }),
    "bridge"
  );
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Implant dentaire 35",
    }),
    "implant"
  );
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Couronne sur implant",
    }),
    "implant"
  );
  assert.equal(
    classifyProtheseSubCategory({
      type: "Prothèse",
      acte_realise: "Versement effectué",
      isVersement: true,
    }),
    null
  );
});

test("hasPatientProtheseSubFilter and countPatientsByProtheseSubFilter filter multi-treatment patients accurately", () => {
  const patients = [
    { id: "p1", full_name: "lpl$" },
    { id: "p2", full_name: "Amine Boudiaf" },
    { id: "p3", full_name: "Meriem Khelifi" },
    { id: "p4", full_name: "Patient Partielle" },
    { id: "p5", full_name: "Patient Soins" },
  ];

  const treatments = [
    {
      patientId: "p1",
      type: "Prothèse",
      acte_realise: "Empreinte primaire",
      toothNumber: ["Haut", "&", "Bas"],
    },
    {
      patientId: "p2",
      type: "Prothèse",
      acte_realise: "Implant dentaire 35",
    },
    {
      patientId: "p3",
      type: "Prothèse",
      acte_realise: "Bridge céramo-métallique 3 éléments (14-15-16)",
    },
    {
      patientId: "p3",
      type: "Prothèse",
      acte_realise: "Implant dentaire 46",
    },
    {
      patientId: "p4",
      type: "Prothèse",
      acte_realise: "Prothèse partielle en résine (PAP)",
    },
    {
      patientId: "p5",
      type: "Soin dentaire",
      acte_realise: "Obturation composite 36",
    },
  ];

  assert.equal(hasPatientProtheseSubFilter(patients[2], treatments, "bridge"), true);
  assert.equal(hasPatientProtheseSubFilter(patients[2], treatments, "implant"), true);
  assert.equal(hasPatientProtheseSubFilter(patients[2], treatments, "totale"), false);
  assert.equal(matchesProtheseSubFilter(treatments[2], "bridge"), true);
  assert.equal(matchesProtheseSubFilter(treatments[2], "implant"), false);

  assert.deepEqual(countPatientsByProtheseSubFilter(patients, treatments), {
    all: 4,
    totale: 1,
    partielle: 1,
    bridge: 1,
    implant: 2,
  });
});
