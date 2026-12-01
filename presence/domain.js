"use strict";

class PresenceError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "PresenceError";
    this.code = code;
  }
}

function requireIdentifier(value, label) {
  if (typeof value !== "string" || !value.trim() || value.length > 200) {
    throw new PresenceError("INVALID_INPUT", `${label} invalide.`);
  }
  return value;
}

function validateMission(mission) {
  if (!mission || typeof mission !== "object") {
    throw new PresenceError("INVALID_INPUT", "Mission invalide.");
  }
  requireIdentifier(mission.id, "Identifiant de mission");
  for (const field of ["collaboratorIds", "managerIds", "clientIds"]) {
    if (!Array.isArray(mission[field]) || mission[field].some((id) => typeof id !== "string" || !id.trim())) {
      throw new PresenceError("INVALID_INPUT", `Liste ${field} invalide.`);
    }
  }
}

function canViewMission(mission, userId) {
  validateMission(mission);
  requireIdentifier(userId, "Identifiant utilisateur");
  return mission.collaboratorIds.includes(userId) ||
    mission.managerIds.includes(userId) ||
    mission.clientIds.includes(userId);
}

function serverTime(value) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new PresenceError("INVALID_INPUT", "Horodatage serveur invalide.");
  }
  return value.toISOString();
}

function declareArrival({ mission, userId, openVisit, visitId, now }) {
  validateMission(mission);
  requireIdentifier(userId, "Identifiant utilisateur");
  requireIdentifier(visitId, "Identifiant de présence");
  if (!mission.collaboratorIds.includes(userId)) {
    throw new PresenceError("FORBIDDEN", "Vous n’êtes pas affecté à cette mission.");
  }
  if (openVisit) {
    throw new PresenceError("ALREADY_PRESENT", "Une présence est déjà en cours.");
  }
  return {
    id: visitId,
    missionId: mission.id,
    collaboratorId: userId,
    arrivedAt: serverTime(now),
    departedAt: null,
    report: null
  };
}

function declareDeparture({ mission, userId, visit, report, now }) {
  validateMission(mission);
  requireIdentifier(userId, "Identifiant utilisateur");
  if (!visit || visit.missionId !== mission.id || visit.collaboratorId !== userId ||
      !mission.collaboratorIds.includes(userId)) {
    throw new PresenceError("FORBIDDEN", "Cette présence n’est pas accessible.");
  }
  if (visit.departedAt) {
    throw new PresenceError("ALREADY_CLOSED", "Cette présence est déjà terminée.");
  }
  if (typeof report !== "string" || !report.trim() || report.trim().length > 4000) {
    throw new PresenceError("INVALID_REPORT", "Le rapport doit contenir entre 1 et 4 000 caractères.");
  }
  const departedAt = serverTime(now);
  const arrivedAt = Date.parse(visit.arrivedAt);
  if (!Number.isFinite(arrivedAt) || Date.parse(departedAt) < arrivedAt) {
    throw new PresenceError("INVALID_TIME", "L’heure de départ précède l’arrivée ou l’arrivée est invalide.");
  }
  return { ...visit, departedAt, report: report.trim() };
}

module.exports = { PresenceError, canViewMission, declareArrival, declareDeparture };
