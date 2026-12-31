import test from "node:test";
import assert from "node:assert/strict";
import {
  IMPLANT_CHIRURGIE_ACTS,
  IMPLANT_COURONNE_ACTS,
  IMPLANT_ALL_ACTS,
  IMPLANT_QUICK_ACTS,
  resolveImplantActGroup,
  isImplantModalContext,
  classifyImplantActIconKind,
} from "./implantActs";
import { isImplantContext, hasImplantTreatment } from "./implantOdontogramHelper";

const UNRELATED_PROTHESE_PATTERN =
  /bridge|amovible|pap\b|pac\b|stellite|rebasage|facette|inlay-core|faux moignon/i;

test("IMPLANT_ALL_ACTS only includes implant and crown-on-implant options", () => {
  assert.ok(IMPLANT_CHIRURGIE_ACTS.length >= 4);
  assert.ok(IMPLANT_COURONNE_ACTS.length >= 4);
  assert.equal(
    IMPLANT_ALL_ACTS.length,
    IMPLANT_CHIRURGIE_ACTS.length + IMPLANT_COURONNE_ACTS.length
  );

  for (const act of IMPLANT_ALL_ACTS) {
    assert.equal(act.category, "Prothèse");
    assert.equal(
      UNRELATED_PROTHESE_PATTERN.test(act.name),
      false,
      `Unexpected non-implant/non-crown act: ${act.name}`
    );
    assert.equal(
      isImplantContext({ acteRealise: act.name }),
      true,
      `Act should preserve implant context: ${act.name}`
    );
    assert.equal(
      hasImplantTreatment([{ acte_realise: act.name, type: act.category }]),
      true,
      `Act should classify as implant treatment: ${act.name}`
    );
  }
});

test("IMPLANT_QUICK_ACTS only contains implant or crown options", () => {
  assert.ok(IMPLANT_QUICK_ACTS.length >= 4);
  for (const label of IMPLANT_QUICK_ACTS) {
    assert.equal(UNRELATED_PROTHESE_PATTERN.test(label), false);
    assert.equal(isImplantContext({ acteRealise: label }), true);
  }
});

test("resolveImplantActGroup separates implant surgical steps from crown-on-implant options", () => {
  assert.equal(resolveImplantActGroup("Pose d'implant dentaire"), "implant");
  assert.equal(resolveImplantActGroup("Vis de cicatrisation (Implant)"), "implant");
  assert.equal(resolveImplantActGroup("Greffe osseuse pré-implantaire"), "implant");
  assert.equal(resolveImplantActGroup("Empreinte sur implant"), "couronne");
  assert.equal(resolveImplantActGroup("Pilier implantaire (Abutment)"), "couronne");
  assert.equal(resolveImplantActGroup("Couronne zircone sur implant"), "couronne");
  assert.equal(resolveImplantActGroup("Couronne céramo-métallique sur implant"), "couronne");
});

test("isImplantModalContext activates for Implant specialty and editing existing Prothèse implant treatments", () => {
  assert.equal(
    isImplantModalContext({
      category: "Prothèse",
      specialtySubType: "Implant",
      selectedBox: "Prothèse",
    }),
    true
  );

  assert.equal(
    isImplantModalContext({
      category: "Soin dentaire",
      specialtySubType: "",
      selectedBox: "Prothèse",
      initialTreatment: {
        type: "Prothèse",
        acte_realise: "Pose d'implant dentaire",
      },
    }),
    true
  );

  assert.equal(
    isImplantModalContext({
      category: "Prothèse",
      specialtySubType: "Prothèse totale",
      selectedBox: "Prothèse",
    }),
    false
  );

  assert.equal(
    isImplantModalContext({
      category: "Prothèse",
      specialtySubType: "",
      selectedBox: "Prothèse",
      initialTreatment: {
        type: "Prothèse",
        acte_realise: "Bridge dentaire",
      },
    }),
    false
  );

  assert.equal(
    isImplantModalContext({
      isGeneralAct: true,
      category: "Prothèse",
      specialtySubType: "Implant",
    }),
    false
  );
});

test("classifyImplantActIconKind distinguishes crown-on-implant options from bare implant screws", () => {
  assert.equal(classifyImplantActIconKind("Pose d'implant dentaire"), "implant");
  assert.equal(classifyImplantActIconKind("Vis de cicatrisation (Implant)"), "implant");
  assert.equal(classifyImplantActIconKind("Contrôle ostéo-intégration implant"), "implant");
  assert.equal(classifyImplantActIconKind("Sinus lift (Implant)"), "implant");
  assert.equal(classifyImplantActIconKind("Dépose d'implant"), "implant");

  assert.equal(classifyImplantActIconKind("Greffe osseuse pré-implantaire"), "none");
  assert.equal(classifyImplantActIconKind("Empreinte sur implant"), "none");
  assert.equal(classifyImplantActIconKind("Pilier implantaire (Abutment)"), "none");

  assert.equal(classifyImplantActIconKind("Couronne provisoire sur implant"), "crown_on_implant");
  assert.equal(classifyImplantActIconKind("Couronne céramo-métallique sur implant"), "crown_on_implant");
  assert.equal(classifyImplantActIconKind("Couronne zircone sur implant"), "crown_on_implant");
  assert.equal(classifyImplantActIconKind("Couronne E-max sur implant"), "crown_on_implant");
  assert.equal(classifyImplantActIconKind("Rescellement / Vissage couronne sur implant"), "crown_on_implant");
});
