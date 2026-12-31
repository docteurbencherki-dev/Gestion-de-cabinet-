import test from "node:test";
import assert from "node:assert/strict";
import {
  PROTHESE_TOTALE_PROCHAIN_RDV_OPTIONS,
  resolveProchainRdvActeOptions,
  resolveProchainRdvPlaceholder,
} from "./prochainRdvOptions";

const SAMPLE_SOIN_ACTS = [
  "Pulpotec",
  "Alésage des canaux",
  "Obturation canalaire",
  "Coiffage pulpaire direct",
  "Obturation composite",
  "Pansement",
];

test("Prothèse totale context returns Prothèse totale options and excludes Soin dentaire acts", () => {
  const options = resolveProchainRdvActeOptions({
    category: "Prothèse",
    selectedBox: "Prothèse",
    isProtheseTotaleContext: true,
    soinActNames: SAMPLE_SOIN_ACTS,
  });

  assert.deepEqual(options, PROTHESE_TOTALE_PROCHAIN_RDV_OPTIONS);
  for (const soinAct of SAMPLE_SOIN_ACTS) {
    assert.equal(options.includes(soinAct), false);
  }
  assert.equal(options.includes("Obturation définitive"), false);
  assert.equal(options.includes("Empreinte secondaire (PEI)"), true);
  assert.equal(options.includes("Essayage esthétique sur cire"), true);
  assert.equal(options.includes("Pose et livraison"), true);
});

test("Prothèse partielle, Bridge, Implant, and general Prothèse contexts exclude Soin dentaire acts", () => {
  const pap = resolveProchainRdvActeOptions({
    category: "Prothèse",
    selectedBox: "Prothèse",
    isProthesePartielleContext: true,
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(pap.some((o) => o.includes("(PAP)")), true);
  assert.equal(pap.includes("Pulpotec"), false);

  const bridge = resolveProchainRdvActeOptions({
    category: "Prothèse",
    selectedBox: "Prothèse",
    isBridgeContext: true,
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(bridge.some((o) => /bridge/i.test(o)), true);
  assert.equal(bridge.includes("Pulpotec"), false);

  const implant = resolveProchainRdvActeOptions({
    category: "Prothèse",
    selectedBox: "Prothèse",
    isImplantOnlyContext: true,
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(implant.some((o) => /implant/i.test(o)), true);
  assert.equal(implant.includes("Pulpotec"), false);

  const generalProthese = resolveProchainRdvActeOptions({
    category: "Prothèse",
    selectedBox: "Prothèse",
    actsForSelectedBox: [{ name: "Prothèse amovible" }],
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(generalProthese.includes("Prothèse amovible"), true);
  assert.equal(generalProthese.includes("Pose et livraison"), true);
  assert.equal(generalProthese.includes("Pulpotec"), false);
});

test("Parodontologie, Esthétique, Orthodontie, Couronne, and Chirurgie exclude Soin dentaire endodontic acts", () => {
  const paro = resolveProchainRdvActeOptions({
    category: "Parodontologie",
    selectedBox: "Parodontologie",
    actsForSelectedBox: [{ name: "Détartrage et polissage" }, { name: "Surfaçage radiculaire" }],
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(paro.includes("Surfaçage radiculaire"), true);
  assert.equal(paro.includes("Maintenance parodontale"), true);
  assert.equal(paro.includes("Réévaluation parodontale"), true);
  for (const soinAct of SAMPLE_SOIN_ACTS) {
    assert.equal(paro.includes(soinAct), false);
  }

  const esthetiqueFacette = resolveProchainRdvActeOptions({
    category: "Esthétique",
    selectedBox: "Esthétique",
    activeEsthetiqueSubType: "Facette",
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(esthetiqueFacette.includes("Essayage facette"), true);
  assert.equal(esthetiqueFacette.includes("Collage facette céramique"), true);
  assert.equal(esthetiqueFacette.includes("Blanchiment au fauteuil (2ème séance)"), false);
  assert.equal(esthetiqueFacette.includes("Pulpotec"), false);

  const esthetiqueBlanchiment = resolveProchainRdvActeOptions({
    category: "Esthétique",
    selectedBox: "Esthétique",
    activeEsthetiqueSubType: "Blanchiment",
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(esthetiqueBlanchiment.includes("Blanchiment au fauteuil (2ème séance)"), true);
  assert.equal(esthetiqueBlanchiment.includes("Essayage facette"), false);
  assert.equal(esthetiqueBlanchiment.includes("Pulpotec"), false);

  const esthetiqueComposite = resolveProchainRdvActeOptions({
    category: "Esthétique",
    selectedBox: "Esthétique",
    activeEsthetiqueSubType: "Composite esthétique",
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(esthetiqueComposite.includes("Stratification composite esthétique"), true);
  assert.equal(esthetiqueComposite.includes("Pulpotec"), false);

  const esthetiqueBijou = resolveProchainRdvActeOptions({
    category: "Esthétique",
    selectedBox: "Esthétique",
    activeEsthetiqueSubType: "Bijou dentaire",
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(esthetiqueBijou.includes("Recollage de bijou dentaire"), true);
  assert.equal(esthetiqueBijou.includes("Pulpotec"), false);

  const esthetiqueGingivo = resolveProchainRdvActeOptions({
    category: "Esthétique",
    selectedBox: "Esthétique",
    activeEsthetiqueSubType: "Gingivoplastie",
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(esthetiqueGingivo.includes("Contrôle cicatrisation gingivale"), true);
  assert.equal(esthetiqueGingivo.includes("Pulpotec"), false);

  const odf = resolveProchainRdvActeOptions({
    category: "Orthodontie",
    selectedBox: "Orthodontie",
    actsForSelectedBox: [{ name: "Activation / Contrôle ODF" }],
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(odf.includes("Activation / Contrôle ODF"), true);
  assert.equal(odf.includes("Obturation canalaire"), false);

  const couronne = resolveProchainRdvActeOptions({
    category: "Couronne",
    selectedBox: "Couronne",
    actsForSelectedBox: [{ name: "Couronne zircone" }],
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(couronne.includes("Couronne zircone"), true);
  assert.equal(couronne.includes("Scellement définitif"), true);
  assert.equal(couronne.includes("Pulpotec"), false);

  const chirurgie = resolveProchainRdvActeOptions({
    category: "Chirurgie",
    selectedBox: "Chirurgie",
    actsForSelectedBox: [{ name: "Extraction chirurgicale" }],
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(chirurgie.includes("Dépose de sutures"), true);
  assert.equal(chirurgie.includes("Contrôle post-opératoire"), true);
  assert.equal(chirurgie.includes("Pulpotec"), false);
});

test("Non-prothèse Soin dentaire context preserves Soin dentaire options and placeholders match each specialty", () => {
  const soinOptions = resolveProchainRdvActeOptions({
    category: "Soin dentaire",
    selectedBox: "Soin dentaire",
    soinActNames: SAMPLE_SOIN_ACTS,
  });
  assert.equal(soinOptions.includes("Pulpotec"), true);
  assert.equal(soinOptions.includes("Obturation définitive"), true);

  assert.equal(
    resolveProchainRdvPlaceholder({ isProtheseTotaleContext: true }),
    "Ex : Empreinte secondaire (PEI), essayage cire..."
  );
  assert.equal(
    resolveProchainRdvPlaceholder({ category: "Parodontologie", selectedBox: "Parodontologie" }),
    "Ex : Surfaçage radiculaire, maintenance parodontale..."
  );
  assert.equal(
    resolveProchainRdvPlaceholder({ category: "Soin dentaire", selectedBox: "Soin dentaire" }),
    "Ex : Obturation définitive, contrôle..."
  );
});
