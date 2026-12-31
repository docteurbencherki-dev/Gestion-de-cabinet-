import test from "node:test";
import assert from "node:assert/strict";
import {
  getActCategorySegmentClass,
  getQuickTariffButtonClass,
  getQuickTariffTier,
} from "./actModalColorScheme";

test("getQuickTariffTier classifies free, low, mid, and high amounts", () => {
  assert.equal(getQuickTariffTier(0), "free");
  assert.equal(getQuickTariffTier(500), "low");
  assert.equal(getQuickTariffTier(1500), "low");
  assert.equal(getQuickTariffTier(2000), "mid");
  assert.equal(getQuickTariffTier(3000), "mid");
  assert.equal(getQuickTariffTier(4000), "high");
  assert.equal(getQuickTariffTier(10000), "high");
});

test("getQuickTariffButtonClass assigns distinct colors per tier for idle and selected states", () => {
  assert.match(getQuickTariffButtonClass(0, false), /slate/);
  assert.match(getQuickTariffButtonClass(1000, false), /sky-50/);
  assert.match(getQuickTariffButtonClass(1000, true), /bg-sky-600/);
  assert.match(getQuickTariffButtonClass(2500, false), /teal-50/);
  assert.match(getQuickTariffButtonClass(2500, true), /bg-teal-600/);
  assert.match(getQuickTariffButtonClass(5000, false), /amber-50/);
  assert.match(getQuickTariffButtonClass(5000, true), /bg-amber-600/);
});

test("getActCategorySegmentClass assigns distinct resting colors to each act category", () => {
  assert.match(getActCategorySegmentClass("Visite et urgence"), /bg-sky-50/);
  assert.match(getActCategorySegmentClass("Soin dentaire"), /bg-emerald-50/);
  assert.match(getActCategorySegmentClass("Chirurgie"), /bg-rose-50/);
  assert.match(getActCategorySegmentClass("Couronne"), /bg-indigo-50/);
});
