import test from "node:test";
import assert from "node:assert/strict";
import type { Treatment } from "../types";
import {
  getSpecialtySectionActionLabel,
  shouldRenderSpecialtyTable,
  sortSpecialtySections,
} from "./specialtyTablesSort";

const PROTHESE_ORDER = [
  "Prothèse totale",
  "Prothèse partielle",
  "Bridge",
  "Implant",
] as const;

type ProtheseKey = (typeof PROTHESE_ORDER)[number];

function classifyProthese(t: Treatment): ProtheseKey | null {
  const text = `${t.type || ""} ${t.acte_realise || ""} ${t.description || ""}`.toLowerCase();
  if (text.includes("implant")) return "Implant";
  if (text.includes("totale")) return "Prothèse totale";
  if (text.includes("partielle")) return "Prothèse partielle";
  if (text.includes("bridge") || text.includes("couronne")) return "Bridge";
  return null;
}

function makeTx(overrides: Partial<Treatment>): Treatment {
  return {
    id: "tx-1",
    patientId: "p1",
    toothNumber: [],
    type: "Prothèse",
    price: 0,
    paid: 0,
    date: "2026-12-01T00:00:00.000Z",
    acte_realise: "",
    observation: "",
    ...overrides,
  };
}

test("returns all 4 sections in default order when empty", () => {
  const result = sortSpecialtySections(PROTHESE_ORDER, [], classifyProthese);
  assert.deepEqual(
    result.map((r) => r.key),
    ["Prothèse totale", "Prothèse partielle", "Bridge", "Implant"]
  );
  assert.ok(result.every((r) => r.items.length === 0));
});

test("moves bottom section (Implant) to the very top when filled with a session", () => {
  const result = sortSpecialtySections(
    PROTHESE_ORDER,
    [
      makeTx({
        id: "nt-1797025000000-imp1",
        acte_realise: "Pose d'implant dentaire",
        date: "2026-12-11T00:00:00.000Z",
      }),
    ],
    classifyProthese
  );
  assert.deepEqual(
    result.map((r) => r.key),
    ["Implant", "Prothèse totale", "Prothèse partielle", "Bridge"]
  );
  assert.equal(result[0].items.length, 1);
  assert.equal(result[1].items.length, 0);
});

test("places newly added same-day session above older same-day or previous-day filled sections", () => {
  const txs: Treatment[] = [
    // Newest session added today in Bridge (even with 00:00:00Z date from date picker)
    makeTx({
      id: "nt-1797026000000-br1",
      acte_realise: "Bridge céramo-métallique",
      date: "2026-12-11T00:00:00.000Z",
    }),
    // Earlier session today in Prothèse totale (from simulation with later clock time)
    makeTx({
      id: "sim-pt-1",
      acte_realise: "Prothèse totale haut + bas",
      date: "2026-12-11T14:30:00.000Z",
    }),
    // Older session last month in Implant
    makeTx({
      id: "sim-imp-1",
      acte_realise: "Implant dentaire 33",
      date: "2026-11-17T00:00:00.000Z",
    }),
  ];

  const result = sortSpecialtySections(PROTHESE_ORDER, txs, classifyProthese);
  assert.deepEqual(
    result.map((r) => r.key),
    ["Bridge", "Prothèse totale", "Implant", "Prothèse partielle"]
  );
});

test("keeps all Esthétique sections open and promotes filled bottom section", () => {
  const esthetiqueOrder = [
    "Facette",
    "Blanchiment",
    "Composite esthétique",
    "Bijou dentaire",
    "Gingivoplastie",
  ] as const;

  const result = sortSpecialtySections(
    esthetiqueOrder,
    [
      makeTx({
        id: "nt-1797027000000-ging1",
        type: "Esthétique",
        acte_realise: "Gingivoplastie laser",
        date: "2026-12-11T00:00:00.000Z",
      }),
    ],
    (t) =>
      t.acte_realise.toLowerCase().includes("gingivoplastie")
        ? "Gingivoplastie"
        : null
  );

  assert.deepEqual(
    result.map((r) => r.key),
    [
      "Gingivoplastie",
      "Facette",
      "Blanchiment",
      "Composite esthétique",
      "Bijou dentaire",
    ]
  );
});

test("hides empty specialty table and labels action button Ajouter when section has 0 sessions", () => {
  assert.equal(shouldRenderSpecialtyTable(0), false);
  assert.equal(shouldRenderSpecialtyTable(-1), false);
  assert.equal(shouldRenderSpecialtyTable(1), true);
  assert.equal(shouldRenderSpecialtyTable(4), true);

  assert.equal(getSpecialtySectionActionLabel(0), "Ajouter");
  assert.equal(getSpecialtySectionActionLabel(1), "Nouvelle séance");
  assert.equal(getSpecialtySectionActionLabel(3), "Nouvelle séance");
});

