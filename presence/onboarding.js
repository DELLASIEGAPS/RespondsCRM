"use strict";

class OnboardingError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "OnboardingError";
    this.code = code;
  }
}

function identifier(value, label) {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 200) {
    throw new OnboardingError("INVALID_INPUT", `${label} invalide.`);
  }
  return value;
}

function time(value) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) {
    throw new OnboardingError("INVALID_INPUT", "Horodatage serveur invalide.");
  }
  return value.toISOString();
}

function title(value) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 180) {
    throw new OnboardingError("INVALID_INPUT", "Le titre doit contenir entre 1 et 180 caractères.");
  }
  return value.trim();
}

function validatePlan(plan) {
  if (!plan || typeof plan !== "object") throw new OnboardingError("INVALID_INPUT", "Parcours invalide.");
  identifier(plan.id, "Identifiant du parcours");
  identifier(plan.subjectId, "Identifiant du bénéficiaire");
  if (!["collaborator", "client"].includes(plan.kind) ||
      !Array.isArray(plan.managerIds) || !plan.managerIds.length ||
      !Array.isArray(plan.tasks) || plan.tasks.length > 100) {
    throw new OnboardingError("INVALID_INPUT", "Parcours invalide.");
  }
  const managers = plan.managerIds.map((id) => identifier(id, "Identifiant du responsable"));
  if (new Set(managers).size !== managers.length) throw new OnboardingError("INVALID_INPUT", "Responsable en double.");
  const ids = new Set();
  for (const task of plan.tasks) {
    if (!task || typeof task !== "object") throw new OnboardingError("INVALID_INPUT", "Étape invalide.");
    identifier(task.id, "Identifiant de l’étape");
    if (ids.has(task.id)) throw new OnboardingError("INVALID_INPUT", "Étape en double.");
    ids.add(task.id);
    title(task.title);
    if ((task.completedAt === null) !== (task.completedBy === null)) {
      throw new OnboardingError("INVALID_INPUT", "État de l’étape invalide.");
    }
    if (task.completedAt !== null) {
      identifier(task.completedBy, "Identifiant de l’auteur");
      if (typeof task.completedAt !== "string" || !Number.isFinite(Date.parse(task.completedAt))) {
        throw new OnboardingError("INVALID_INPUT", "Date de l’étape invalide.");
      }
    }
  }
}

function canViewPlan(plan, userId) {
  validatePlan(plan);
  identifier(userId, "Identifiant utilisateur");
  return plan.subjectId === userId || plan.managerIds.includes(userId);
}

function createPlan({ id, kind, subjectId, managerIds, tasks, actorId }) {
  identifier(actorId, "Identifiant utilisateur");
  if (!Array.isArray(tasks)) throw new OnboardingError("INVALID_INPUT", "Liste des étapes invalide.");
  const plan = {
    id, kind, subjectId,
    managerIds: Array.isArray(managerIds) ? [...managerIds] : managerIds,
    tasks: tasks.map((task) => {
      if (!task || typeof task !== "object") throw new OnboardingError("INVALID_INPUT", "Étape invalide.");
      return { id: task.id, title: title(task.title), completedAt: null, completedBy: null };
    })
  };
  validatePlan(plan);
  if (!plan.managerIds.includes(actorId)) throw new OnboardingError("FORBIDDEN", "Responsable non affecté.");
  return plan;
}

function setTaskCompleted({ plan, taskId, userId, completed, now }) {
  validatePlan(plan);
  identifier(userId, "Identifiant utilisateur");
  identifier(taskId, "Identifiant de l’étape");
  if (!canViewPlan(plan, userId)) throw new OnboardingError("FORBIDDEN", "Parcours non accessible.");
  if (typeof completed !== "boolean") throw new OnboardingError("INVALID_INPUT", "État invalide.");
  const index = plan.tasks.findIndex((task) => task.id === taskId);
  if (index < 0) throw new OnboardingError("NOT_FOUND", "Étape introuvable.");
  const task = plan.tasks[index];
  if ((task.completedAt !== null) === completed) {
    throw new OnboardingError("NO_CHANGE", "Cette étape possède déjà cet état.");
  }
  const changedAt = time(now);
  if (!completed && Date.parse(changedAt) < Date.parse(task.completedAt)) {
    throw new OnboardingError("INVALID_TIME", "L’heure serveur précède la validation de l’étape.");
  }
  const tasks = plan.tasks.map((item, itemIndex) => itemIndex === index
    ? { ...item, completedAt: completed ? changedAt : null, completedBy: completed ? userId : null }
    : { ...item });
  return { ...plan, managerIds: [...plan.managerIds], tasks };
}

function progress(plan) {
  validatePlan(plan);
  const completed = plan.tasks.filter((task) => task.completedAt !== null).length;
  return { completed, total: plan.tasks.length };
}

module.exports = { OnboardingError, canViewPlan, createPlan, setTaskCompleted, progress };
