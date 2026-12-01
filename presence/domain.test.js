"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { PresenceError, canViewMission, declareArrival, declareDeparture } = require("./domain");

const mission = {
  id: "mission-1",
  collaboratorIds: ["worker"],
  managerIds: ["manager"],
  clientIds: ["client"]
};
const arrivalTime = new Date("2026-12-01T08:30:00Z");
const departureTime = new Date("2026-12-01T17:00:00Z");

function arrival(overrides = {}) {
  return declareArrival({
    mission, userId: "worker", openVisit: null, visitId: "visit-1", now: arrivalTime, ...overrides
  });
}

function failsWith(code, action) {
  assert.throws(action, (error) => error instanceof PresenceError && error.code === code);
}

test("seuls les participants expressément affectés voient la mission", () => {
  for (const user of ["worker", "manager", "client"]) assert.equal(canViewMission(mission, user), true);
  assert.equal(canViewMission(mission, "other-client"), false);
  assert.equal(canViewMission({ ...mission, id: "mission-2", clientIds: ["other-client"] }, "client"), false);
});

test("le collaborateur affecté déclare son arrivée avec l'heure serveur", () => {
  assert.deepEqual(arrival(), {
    id: "visit-1", missionId: "mission-1", collaboratorId: "worker",
    arrivedAt: "2026-12-01T08:30:00.000Z", departedAt: null, report: null
  });
});

test("un client, un responsable ou un tiers ne peut pas déclarer l'arrivée du collaborateur", () => {
  for (const userId of ["client", "manager", "other"]) {
    failsWith("FORBIDDEN", () => arrival({ userId }));
  }
});

test("une présence déjà ouverte interdit une nouvelle arrivée", () => {
  failsWith("ALREADY_PRESENT", () => arrival({ openVisit: arrival() }));
});

test("le départ exige un rapport et conserve l'identité de la présence", () => {
  const visit = arrival();
  const closed = declareDeparture({ mission, userId: "worker", visit, report: " Intervention terminée. ", now: departureTime });
  assert.equal(closed.report, "Intervention terminée.");
  assert.equal(closed.departedAt, "2026-12-01T17:00:00.000Z");
  assert.equal(closed.id, visit.id);
  assert.equal(visit.departedAt, null);
});

test("départ : rapport vide ou excessif, double clôture et heure incohérente refusés", () => {
  const visit = arrival();
  const input = { mission, userId: "worker", visit, report: "Rapport", now: departureTime };
  failsWith("INVALID_REPORT", () => declareDeparture({ ...input, report: " " }));
  failsWith("INVALID_REPORT", () => declareDeparture({ ...input, report: "x".repeat(4001) }));
  failsWith("ALREADY_CLOSED", () => declareDeparture({ ...input, visit: { ...visit, departedAt: departureTime.toISOString() } }));
  failsWith("INVALID_TIME", () => declareDeparture({ ...input, now: new Date("2026-12-01T07:00:00Z") }));
});

test("départ : identité ou mission différente et collaborateur désaffecté refusés", () => {
  const visit = arrival();
  const input = { mission, userId: "worker", visit, report: "Rapport", now: departureTime };
  failsWith("FORBIDDEN", () => declareDeparture({ ...input, userId: "client" }));
  failsWith("FORBIDDEN", () => declareDeparture({ ...input, mission: { ...mission, id: "mission-2" } }));
  failsWith("FORBIDDEN", () => declareDeparture({ ...input, mission: { ...mission, collaboratorIds: [] } }));
});

test("des données de mission et des horodatages invalides sont refusés", () => {
  failsWith("INVALID_INPUT", () => canViewMission({ ...mission, clientIds: null }, "client"));
  failsWith("INVALID_INPUT", () => arrival({ now: new Date("invalid") }));
  failsWith("INVALID_INPUT", () => arrival({ visitId: "" }));
});
