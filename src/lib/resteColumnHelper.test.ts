import test from "node:test";
import assert from "node:assert/strict";
import {
  ALWAYS_SHOW_RESTE_COLUMN,
  formatResteCellText,
  getSpecialtyTableColumnCount,
} from "./resteColumnHelper";

test("Reste column is always enabled unconditionally", () => {
  assert.equal(ALWAYS_SHOW_RESTE_COLUMN, true);
});

test("specialty table column count always includes the fixed Reste column", () => {
  assert.equal(getSpecialtyTableColumnCount(true), 7);
  assert.equal(getSpecialtyTableColumnCount(false), 6);
});

test("formatResteCellText renders 0 with currency for settled acts and debt when positive", () => {
  assert.equal(formatResteCellText(0, "DA"), "0 DA");
  assert.equal(formatResteCellText(-50, "DA"), "0 DA");
  assert.equal(formatResteCellText(400, "DA"), "400 DA");
  assert.equal(formatResteCellText(1500, "DA").replace(/\s/g, " "), "1 500 DA");
});

test("formatResteCellText renders em-dash for zero-remaining versement rows", () => {
  assert.equal(formatResteCellText(0, "DA", { isVersement: true }), "—");
  assert.equal(formatResteCellText(200, "DA", { isVersement: true }), "200 DA");
});
