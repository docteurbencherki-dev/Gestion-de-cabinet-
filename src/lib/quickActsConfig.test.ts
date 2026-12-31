import test from "node:test";
import assert from "node:assert/strict";
import {
  ALL_CLINICAL_ACTS,
  AUTRE_MATERIAU_ACT_NAME,
  COIFFAGE_DIRECT_ACT_NAME,
  COIFFAGE_INDIRECT_ACT_NAME,
  ENDODONTIE_CANONICAL_ORDER,
  PROTECTED_NON_DELETABLE_QUICK_ACTS,
  SOIN_DEFINITIF_CANONICAL_ORDER,
  extractCoiffageMaterialLabel,
  extractCustomMaterialLabel,
  formatCoiffageActName,
  formatCustomMaterialActName,
  getCoiffageCanonicalName,
  getCoiffageKind,
  isCoiffageActName,
  isCuretagePansementActName,
  isCuretageProvisoireActName,
  isCustomMaterialActName,
  isEndoActName,
  isProtectedQuickActName,
  inferMissingBaseActNames,
  migrateSoinDentaireActsOrderAndEntries,
  normalizeStoredActsArray,
  resolveActIconAndLockKey,
  resolveSoinGroup,
  type ClinicalAct,
} from "./quickActsConfig";
import {
  applyExclusiveEndoCanalStageSelection,
  isMedicationCanalaireActName,
} from "./couronneActsGrouping";

test("ALL_CLINICAL_ACTS places Soins définitifs acts in exact canonical order", () => {
  const defActs = ALL_CLINICAL_ACTS.filter(
    (a) => a.category === "Soin dentaire" && resolveSoinGroup(a) === "soin_definitif"
  ).map((a) => a.name);

  assert.deepEqual(defActs, [
    "Coiffage pulpaire direct",
    "Coiffage pulpaire indirect",
    "Obturation composite",
    "Obturation amalgame",
    "Autre matériau d'obturation",
    "Curetage + calmant",
    "Curetage + pansement provisoire",
  ]);
});

test("ALL_CLINICAL_ACTS places Endodontie acts in exact canonical order with Laisser la dent ouverte", () => {
  const endoActs = ALL_CLINICAL_ACTS.filter(
    (a) => a.category === "Soin dentaire" && resolveSoinGroup(a) === "endodontie"
  ).map((a) => a.name);

  assert.deepEqual(endoActs, [
    "Cavité d'accès",
    "Pulpotec",
    "Laisser la dent ouverte",
    "Alésage des canaux",
    "Médication canalaire",
    "Obturation canalaire",
    "Désobturation canalaire",
    "Retrait d'instrument",
    "Bypass",
  ]);
});

test("resolveSoinGroup maps Curetage + calmant / pansement / provisoire to soin_definitif and Laisser la dent ouverte to endodontie", () => {
  assert.equal(isCuretageProvisoireActName("Curetage + pansement provisoire"), true);
  assert.equal(isCuretagePansementActName("Curetage + calmant"), true);
  assert.equal(isCuretagePansementActName("Curetage + pansement"), true);
  assert.equal(isCuretagePansementActName("Curetage + pansement provisoire"), true);
  assert.equal(resolveSoinGroup({ name: "Curetage + calmant" }), "soin_definitif");
  assert.equal(
    resolveSoinGroup({ name: "Curetage + pansement provisoire" }),
    "soin_definitif"
  );
  assert.equal(resolveSoinGroup({ name: "Laisser la dent ouverte" }), "endodontie");
});

test("migrateSoinDentaireActsOrderAndEntries removes Acte temporaire and migrates Curetage + calmant / provisoire to Soins définitifs", () => {
  const legacyStored = [
    { name: "Curetage + pansement", category: "Soin dentaire", defaultPrice: 1500, prices: [1500], soinGroup: "acte_temporaire" },
    { name: "Curetage + pansement provisoire", category: "Soin dentaire", defaultPrice: 1700, prices: [1700], soinGroup: "acte_temporaire" },
    { name: "Laisser la dent ouverte", category: "Soin dentaire", defaultPrice: 1600, prices: [1600], soinGroup: "acte_temporaire" },
    { name: "Pulpotec", category: "Soin dentaire", defaultPrice: 4500, prices: [4500], soinGroup: "endodontie" },
    { name: "Alésage des canaux", category: "Soin dentaire", defaultPrice: 2500, prices: [2500], soinGroup: "endodontie" },
    { name: "Obturation canalaire", category: "Soin dentaire", defaultPrice: 6000, prices: [6000], soinGroup: "endodontie" },
    { name: "Coiffage pulpaire direct", category: "Soin dentaire", defaultPrice: 2500, prices: [2500], soinGroup: "soin_definitif" },
    { name: "Coiffage pulpaire indirect", category: "Soin dentaire", defaultPrice: 2000, prices: [2000], soinGroup: "soin_definitif" },
    { name: "Obturation composite", category: "Soin dentaire", defaultPrice: 3500, prices: [3500], soinGroup: "soin_definitif" },
    { name: "Obturation amalgame", category: "Soin dentaire", defaultPrice: 3000, prices: [3000], soinGroup: "soin_definitif" },
    { name: "Cavité d'accès", category: "Soin dentaire", defaultPrice: 1500, prices: [1500], soinGroup: "endodontie" },
    { name: "Pansement", category: "Soin dentaire", defaultPrice: 1500, prices: [1500], soinGroup: "endodontie" },
    { name: "Calmant", category: "Soin dentaire", defaultPrice: 1500, prices: [1500], soinGroup: "endodontie" },
    { name: "Reconstitution corono-radiculaire (RCR)", category: "Soin dentaire", defaultPrice: 7000, prices: [7000], soinGroup: "reconstruction_complexe" },
    { name: "Overlay", category: "Soin dentaire", defaultPrice: 15000, prices: [15000], soinGroup: "reconstruction_complexe" },
  ] as unknown as ClinicalAct[];

  const { next, changed } = migrateSoinDentaireActsOrderAndEntries(legacyStored);
  assert.equal(changed, true);

  const defNames = next
    .filter((a) => resolveSoinGroup(a) === "soin_definitif")
    .map((a) => a.name);
  assert.deepEqual(defNames, SOIN_DEFINITIF_CANONICAL_ORDER);
  assert.equal(next.find((a) => a.name === "Curetage + pansement provisoire")?.defaultPrice, 1700);
  assert.equal(next.find((a) => a.name === "Curetage + calmant")?.defaultPrice, 1500);
  assert.equal(next.find((a) => a.name === "Curetage + pansement"), undefined);

  const endoNames = next
    .filter((a) => resolveSoinGroup(a) === "endodontie")
    .map((a) => a.name);
  assert.deepEqual(endoNames, ENDODONTIE_CANONICAL_ORDER);

  assert.equal(next.find((a) => a.name === "Laisser la dent ouverte")?.defaultPrice, 1600);
  assert.equal(next.find((a) => a.name === "Pulpotec")?.defaultPrice, 4500);
  assert.equal(next.find((a) => a.name === "Pansement"), undefined);
  assert.equal(next.find((a) => a.name === "Calmant"), undefined);
  assert.equal(next.find((a) => a.name === "Reconstitution corono-radiculaire (RCR)"), undefined);
});

test("ALL_CLINICAL_ACTS includes unified Reconstitution corono-radiculaire avec tenon instead of separate fibré/métallique or RCR", () => {
  const tenonActs = ALL_CLINICAL_ACTS.filter((a) =>
    a.name.toLowerCase().includes("tenon")
  );
  assert.deepEqual(
    tenonActs.map((a) => a.name),
    ["Reconstitution corono-radiculaire avec tenon"]
  );
  assert.equal(tenonActs[0]?.soinGroup, "reconstruction_complexe");

  const rcrOnly = ALL_CLINICAL_ACTS.find(
    (a) =>
      a.name.toLowerCase() === "reconstitution corono-radiculaire (rcr)" ||
      a.name.toLowerCase() === "reconstitution corono-radiculaire" ||
      /\brcr\b/i.test(a.name)
  );
  assert.equal(rcrOnly, undefined);
});

test("migrateSoinDentaireActsOrderAndEntries consolidates legacy fibré and métallique tenon acts into unified Reconstitution corono-radiculaire avec tenon", () => {
  const stored = [
    { name: "Reconstitution par composite complexe", category: "Soin dentaire", defaultPrice: 4500, prices: [4500], soinGroup: "reconstruction_complexe" },
    { name: "Reconstitution avec tenon fibré", category: "Soin dentaire", defaultPrice: 6000, prices: [6000], soinGroup: "reconstruction_complexe" },
    { name: "Reconstitution avec tenon métallique", category: "Soin dentaire", defaultPrice: 5000, prices: [5000], soinGroup: "reconstruction_complexe" },
  ] as unknown as ClinicalAct[];

  const { next, changed } = migrateSoinDentaireActsOrderAndEntries(stored);
  assert.equal(changed, true);

  const tenonEntries = next.filter((a) => a.name.toLowerCase().includes("tenon"));
  assert.deepEqual(
    tenonEntries.map((a) => a.name),
    ["Reconstitution corono-radiculaire avec tenon"]
  );
});

test("Autre matériau d'obturation helpers format, detect, extract, and stay out of Endodontie", () => {
  assert.equal(formatCustomMaterialActName(""), AUTRE_MATERIAU_ACT_NAME);
  assert.equal(formatCustomMaterialActName("CVI"), "Obturation : CVI");
  assert.equal(formatCustomMaterialActName("Obturation : Biodentine"), "Obturation : Biodentine");

  assert.equal(isCustomMaterialActName(AUTRE_MATERIAU_ACT_NAME), true);
  assert.equal(isCustomMaterialActName("Obturation : CVI"), true);
  assert.equal(isCustomMaterialActName("Obturation (Fuji IX)"), true);
  assert.equal(isCustomMaterialActName("Obturation composite"), false);
  assert.equal(isCustomMaterialActName("Obturation amalgame"), false);
  assert.equal(isCustomMaterialActName("Obturation canalaire"), false);

  assert.equal(extractCustomMaterialLabel("Obturation : CVI"), "CVI");
  assert.equal(extractCustomMaterialLabel(AUTRE_MATERIAU_ACT_NAME), "");
  assert.equal(isEndoActName("Obturation : Endoseal"), false);
  assert.equal(isEndoActName("Médication canalaire"), true);
  assert.equal(isEndoActName("Désobturation canalaire"), true);
  assert.equal(isEndoActName("Retrait d'instrument"), true);
  assert.equal(isEndoActName("Bypass"), true);
});

test("Coiffage pulpaire direct and indirect helpers format, distinguish kind, extract label, and stay out of Endodontie", () => {
  assert.equal(getCoiffageKind("Coiffage pulpaire direct"), "direct");
  assert.equal(getCoiffageKind("Coiffage pulpaire direct : MTA"), "direct");
  assert.equal(getCoiffageKind("Coiffage pulpaire indirect"), "indirect");
  assert.equal(getCoiffageKind("Coiffage pulpaire indirect : Dycal"), "indirect");
  assert.equal(getCoiffageKind("Obturation composite"), null);

  assert.equal(isCoiffageActName("Coiffage pulpaire direct : MTA"), true);
  assert.equal(isCoiffageActName("Coiffage pulpaire indirect : Biodentine"), true);
  assert.equal(isCoiffageActName("Obturation : Biodentine"), false);

  assert.equal(getCoiffageCanonicalName("Coiffage pulpaire direct : MTA"), COIFFAGE_DIRECT_ACT_NAME);
  assert.equal(getCoiffageCanonicalName("Coiffage pulpaire indirect : Biodentine"), COIFFAGE_INDIRECT_ACT_NAME);

  assert.equal(formatCoiffageActName("direct", ""), COIFFAGE_DIRECT_ACT_NAME);
  assert.equal(formatCoiffageActName("direct", "MTA"), "Coiffage pulpaire direct : MTA");
  assert.equal(formatCoiffageActName("indirect", ""), COIFFAGE_INDIRECT_ACT_NAME);
  assert.equal(formatCoiffageActName("indirect", "Biodentine"), "Coiffage pulpaire indirect : Biodentine");
  assert.equal(
    formatCoiffageActName("indirect", "Coiffage pulpaire indirect : Dycal"),
    "Coiffage pulpaire indirect : Dycal"
  );

  assert.equal(extractCoiffageMaterialLabel("Coiffage pulpaire direct : MTA"), "MTA");
  assert.equal(extractCoiffageMaterialLabel("Coiffage pulpaire indirect : Hydroxyde de calcium"), "Hydroxyde de calcium");
  assert.equal(extractCoiffageMaterialLabel("Coiffage pulpaire direct"), "");

  assert.equal(isEndoActName("Coiffage pulpaire direct : Endocem"), false);
  assert.equal(isMedicationCanalaireActName("Coiffage pulpaire indirect : Hydroxyde de calcium"), false);
  assert.deepEqual(
    applyExclusiveEndoCanalStageSelection(
      ["Coiffage pulpaire indirect : Hydroxyde de calcium"],
      "Médication canalaire"
    ),
    ["Coiffage pulpaire indirect : Hydroxyde de calcium", "Médication canalaire"]
  );
});

test("Reconstruction complexe uses Onlay and Overlay without Inlay / Onlay and migrates legacy entries", () => {
  const reconNames = ALL_CLINICAL_ACTS.filter(
    (a) => a.category === "Soin dentaire" && resolveSoinGroup(a) === "reconstruction_complexe"
  ).map((a) => a.name);

  assert.deepEqual(reconNames, [
    "Reconstitution par composite complexe",
    "Reconstitution corono-radiculaire avec tenon",
    "Onlay",
    "Overlay",
  ]);

  const legacy = [
    { name: "Reconstitution par composite complexe", category: "Soin dentaire", defaultPrice: 4500, prices: [4500], soinGroup: "reconstruction_complexe" },
    { name: "Reconstitution corono-radiculaire avec tenon", category: "Soin dentaire", defaultPrice: 6000, prices: [6000], soinGroup: "reconstruction_complexe" },
    { name: "Inlay / Onlay", category: "Soin dentaire", defaultPrice: 13500, prices: [13500], soinGroup: "reconstruction_complexe" },
    { name: "Overlay", category: "Soin dentaire", defaultPrice: 14000, prices: [14000], soinGroup: "reconstruction_complexe" },
  ] as unknown as ClinicalAct[];

  const { next, changed } = migrateSoinDentaireActsOrderAndEntries(legacy);
  assert.equal(changed, true);
  assert.equal(next.find((a) => a.name === "Inlay / Onlay"), undefined);
  assert.equal(next.find((a) => a.name === "Onlay")?.defaultPrice, 13500);
  assert.equal(next.find((a) => a.name === "Overlay")?.defaultPrice, 14000);
});

test("isProtectedQuickActName locks the five canonical Soin acts without odontogram shapes", () => {
  assert.deepEqual(PROTECTED_NON_DELETABLE_QUICK_ACTS, [
    "Coiffage pulpaire direct",
    "Coiffage pulpaire indirect",
    "Désobturation canalaire",
    "Retrait d'instrument",
    "Bypass",
  ]);

  for (const name of PROTECTED_NON_DELETABLE_QUICK_ACTS) {
    assert.equal(isProtectedQuickActName(name), true);
  }

  assert.equal(isProtectedQuickActName("desobturation canalaire"), true);
  assert.equal(isProtectedQuickActName("  BYPASS  "), true);
  assert.equal(isProtectedQuickActName("Acte personnalisé"), false);
  assert.equal(isProtectedQuickActName(""), false);
});

test("normalizeStoredActsArray preserves empty-name act rows without collapsing them and still deduplicates non-empty names", () => {
  const soinNormalized = normalizeStoredActsArray(
    [
      { name: "", prices: [2500, 3000], soinGroup: "soin_definitif" },
      { name: "   ", prices: [4000], soinGroup: "endodontie" },
      { name: "Obturation composite", prices: [3500], soinGroup: "soin_definitif" },
      { name: "obturation composite", prices: [5000], soinGroup: "soin_definitif" },
      { name: "", prices: [6000], soinGroup: "reconstruction_complexe" },
      { name: null, prices: [1000] },
    ],
    "Soin dentaire",
    [1000, 2000]
  );

  assert.equal(soinNormalized.length, 4);
  assert.equal(soinNormalized[0].name, "");
  assert.deepEqual(soinNormalized[0].prices, [2500, 3000]);
  assert.equal(soinNormalized[0].soinGroup, "soin_definitif");

  assert.equal(soinNormalized[1].name, "");
  assert.deepEqual(soinNormalized[1].prices, [4000]);
  assert.equal(soinNormalized[1].soinGroup, "endodontie");

  assert.equal(soinNormalized[2].name, "Obturation composite");
  assert.deepEqual(soinNormalized[2].prices, [3500]);

  assert.equal(soinNormalized[3].name, "");
  assert.deepEqual(soinNormalized[3].prices, [6000]);
  assert.equal(soinNormalized[3].soinGroup, "reconstruction_complexe");

  const visiteNormalized = normalizeStoredActsArray(
    [
      { name: "", prices: [1500], visiteUrgenceGroup: "visite" },
      { name: "", prices: [2000], visiteUrgenceGroup: "urgence" },
    ],
    "Visite et urgence",
    [1000]
  );

  assert.equal(visiteNormalized.length, 2);
  assert.equal(visiteNormalized[0].visiteUrgenceGroup, "visite");
  assert.equal(visiteNormalized[1].visiteUrgenceGroup, "urgence");
});

test("resolveActIconAndLockKey and normalizeStoredActsArray preserve and infer baseActName for cleared Soin acts", () => {
  assert.equal(
    resolveActIconAndLockKey({ name: "", baseActName: "Obturation composite" }),
    "Obturation composite"
  );
  assert.equal(
    resolveActIconAndLockKey({ name: "Composite esthétique", baseActName: "Obturation composite" }),
    "Obturation composite"
  );
  assert.equal(resolveActIconAndLockKey({ name: "Obturation amalgame" }), "Obturation amalgame");

  // Explicit baseActName survives normalization even when name is empty
  const explicit = normalizeStoredActsArray(
    [
      {
        name: "",
        baseActName: "Obturation composite",
        prices: [2500, 3000],
        soinGroup: "soin_definitif",
      },
    ],
    "Soin dentaire",
    [1000]
  );
  assert.equal(explicit[0].name, "");
  assert.equal(explicit[0].baseActName, "Obturation composite");

  // Legacy already-cleared row without baseActName infers the single missing canonical act
  const legacySoinDef = [
    { name: "Coiffage pulpaire direct", category: "Soin dentaire", prices: [1500], soinGroup: "soin_definitif" },
    { name: "Coiffage pulpaire indirect", category: "Soin dentaire", prices: [1500], soinGroup: "soin_definitif" },
    { name: "", category: "Soin dentaire", prices: [2500], soinGroup: "soin_definitif" },
    { name: "Obturation amalgame", category: "Soin dentaire", prices: [2000], soinGroup: "soin_definitif" },
    { name: "Autre matériau d'obturation", category: "Soin dentaire", prices: [2000], soinGroup: "soin_definitif" },
    { name: "Curetage + calmant", category: "Soin dentaire", prices: [1000], soinGroup: "soin_definitif" },
    { name: "Curetage + pansement provisoire", category: "Soin dentaire", prices: [1000], soinGroup: "soin_definitif" },
  ] as ClinicalAct[];
  const inferred = inferMissingBaseActNames(legacySoinDef, "Soin dentaire");
  assert.equal(inferred[2].name, "");
  assert.equal(inferred[2].baseActName, "Obturation composite");
});

test("Visite et urgence removes Extraction d'urgence and migrates Consultation / Bilan dentaire to Consultation", () => {
  const defaultUrgence = ALL_CLINICAL_ACTS.filter((a) => a.category === "Urgence").map((a) => a.name);
  assert.equal(defaultUrgence.includes("Extraction d'urgence"), false);

  const defaultVisite = ALL_CLINICAL_ACTS.filter((a) => a.category === "Visite").map((a) => a.name);
  assert.equal(defaultVisite.includes("Consultation"), true);
  assert.equal(defaultVisite.includes("Consultation / Bilan dentaire"), false);

  const normalized = normalizeStoredActsArray(
    [
      { name: "Consultation / Bilan dentaire", prices: [1000], visiteUrgenceGroup: "visite" },
      { name: "Extraction d'urgence", prices: [2500], visiteUrgenceGroup: "urgence" },
      { name: "Extraction d’urgence", prices: [2500], visiteUrgenceGroup: "urgence" },
      { name: "Drainage d'abcès / Incision", prices: [3000], visiteUrgenceGroup: "urgence" },
    ],
    "Visite et urgence",
    [1000]
  );

  assert.deepEqual(
    normalized.map((a) => a.name),
    ["Consultation", "Drainage d'abcès / Incision"]
  );
});




