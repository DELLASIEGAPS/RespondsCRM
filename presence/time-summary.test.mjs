import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeTime, formatDuration } from "./time-summary.mjs";

const event = (type, time) => ({ type, at: `2026-12-01T${time}:00.000Z` });
const at = (time) => Date.parse(`2026-12-01T${time}:00.000Z`);

test("calcule le travail et les pauses d'une journée complète", () => {
  const events = [
    event("arrival", "08:00"), event("lunch_start", "12:00"), event("resume", "13:00"),
    event("break_start", "15:00"), event("resume", "15:15"), event("departure", "17:00")
  ];
  assert.deepEqual(summarizeTime(events, at("18:00")), {
    elapsedMs: 9 * 3600000, workMs: 7.75 * 3600000, lunchMs: 3600000, breakMs: 15 * 60000
  });
  assert.equal(formatDuration(7.75 * 3600000), "7 h 45 min 00 s");
});

test("compte une pause en cours et maintient le travail constant", () => {
  const events = [event("arrival", "08:00"), event("lunch_start", "12:00")];
  assert.deepEqual(summarizeTime(events, at("12:30")), {
    elapsedMs: 4.5 * 3600000, workMs: 4 * 3600000, lunchMs: 30 * 60000, breakMs: 0
  });
});

test("calcule plusieurs pauses et traite un journal vide", () => {
  const events = [event("arrival", "08:00"), event("break_start", "09:00"), event("resume", "09:10"),
    event("break_start", "10:00"), event("resume", "10:05")];
  assert.equal(summarizeTime(events, at("11:00")).breakMs, 15 * 60000);
  assert.deepEqual(summarizeTime([], at("11:00")), { elapsedMs: 0, workMs: 0, lunchMs: 0, breakMs: 0 });
});

test("refuse les séquences et les horloges incohérentes", () => {
  assert.throws(() => summarizeTime([event("arrival", "08:00"), event("resume", "09:00")], at("10:00")));
  assert.throws(() => summarizeTime([event("arrival", "08:00"), event("lunch_start", "09:00"), event("departure", "10:00")], at("11:00")));
  assert.throws(() => summarizeTime([event("arrival", "08:00"), event("break_start", "07:00")], at("10:00")));
  assert.throws(() => summarizeTime([event("arrival", "08:00")], at("07:00")), /horloge/);
  assert.throws(() => formatDuration(-1));
});
