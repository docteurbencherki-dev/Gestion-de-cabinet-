import test from "node:test";
import assert from "node:assert/strict";
import {
  getAgendaDayTemporalState,
  getAgendaWeekColumnBgClass,
  getAgendaWeekHeaderBgClass,
  isAgendaDayPast,
} from "./agendaDayTemporal";

test("getAgendaDayTemporalState classifies past, today, and future using local calendar dates", () => {
  const ref = new Date(2027, 0, 1, 15, 30); // Jan 1, 2027 15:30 local
  assert.equal(getAgendaDayTemporalState(new Date(2026, 11, 31, 23, 59), ref), "past");
  assert.equal(getAgendaDayTemporalState(new Date(2026, 11, 26, 8, 0), ref), "past");
  assert.equal(getAgendaDayTemporalState(new Date(2027, 0, 1, 0, 1), ref), "today");
  assert.equal(getAgendaDayTemporalState(new Date(2027, 0, 1, 23, 59), ref), "today");
  assert.equal(getAgendaDayTemporalState(new Date(2027, 0, 2, 0, 1), ref), "future");
});

test("isAgendaDayPast returns true only for dates strictly before today", () => {
  const ref = new Date(2027, 0, 1, 9, 0);
  assert.equal(isAgendaDayPast(new Date(2026, 11, 31), ref), true);
  assert.equal(isAgendaDayPast(new Date(2027, 0, 1), ref), false);
  assert.equal(isAgendaDayPast(new Date(2027, 0, 2), ref), false);
});

test("weekly header and column classes visually differentiate past, today, and future", () => {
  assert.match(getAgendaWeekHeaderBgClass("past"), /slate-200/);
  assert.match(getAgendaWeekHeaderBgClass("today"), /blue-50/);
  assert.match(getAgendaWeekHeaderBgClass("future"), /#ede8e8/);

  assert.match(getAgendaWeekColumnBgClass("past", undefined, false), /repeating-linear-gradient/);
  assert.match(getAgendaWeekColumnBgClass("today", undefined, false), /bg-blue-50\/25/);
  assert.equal(getAgendaWeekColumnBgClass("future", undefined, false), "bg-white hover:bg-blue-50/25");
});
