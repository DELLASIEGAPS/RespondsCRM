"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { OnboardingError, canViewPlan, createPlan, setTaskCompleted, progress } = require("./onboarding");

const now = new Date("2026-12-01T10:00:00Z");
function plan(kind = "client") {
  return createPlan({
    id: `${kind}-plan`, kind, subjectId: kind, managerIds: ["manager"],
    tasks: [{ id: "step-1", title: " Présentation " }, { id: "step-2", title: "Accès" }],
    actorId: "manager"
  });
}
function fails(code, action) {
  assert.throws(action, (error) => error instanceof OnboardingError && error.code === code);
}

test("les parcours client et collaborateur sont créés par un responsable affecté", () => {
  for (const kind of ["client", "collaborator"]) {
    const result = plan(kind);
    assert.equal(result.tasks[0].title, "Présentation");
    assert.deepEqual(progress(result), { completed: 0, total: 2 });
  }
  fails("FORBIDDEN", () => createPlan({ id: "x", kind: "client", subjectId: "client", managerIds: ["manager"], tasks: [], actorId: "other" }));
});

test("seuls le bénéficiaire et les responsables affectés accèdent au parcours", () => {
  for (const kind of ["client", "collaborator"]) {
    const result = plan(kind);
    assert.equal(canViewPlan(result, kind), true);
    assert.equal(canViewPlan(result, "manager"), true);
    assert.equal(canViewPlan(result, "other"), false);
    fails("FORBIDDEN", () => setTaskCompleted({ plan: result, taskId: "step-1", userId: "other", completed: true, now }));
  }
});

test("une étape est suivie avec l'auteur et l'horodatage fournis par le serveur", () => {
  const original = plan();
  const updated = setTaskCompleted({ plan: original, taskId: "step-1", userId: "client", completed: true, now });
  assert.equal(original.tasks[0].completedAt, null);
  assert.equal(updated.tasks[0].completedAt, now.toISOString());
  assert.equal(updated.tasks[0].completedBy, "client");
  assert.deepEqual(progress(updated), { completed: 1, total: 2 });
  const reopened = setTaskCompleted({ plan: updated, taskId: "step-1", userId: "manager", completed: false, now });
  assert.equal(reopened.tasks[0].completedAt, null);
  assert.deepEqual(progress(reopened), { completed: 0, total: 2 });
});

test("les demandes incohérentes et les tâches absentes sont refusées", () => {
  const original = plan();
  fails("NOT_FOUND", () => setTaskCompleted({ plan: original, taskId: "missing", userId: "client", completed: true, now }));
  fails("INVALID_INPUT", () => setTaskCompleted({ plan: original, taskId: "step-1", userId: "client", completed: "true", now }));
  fails("INVALID_INPUT", () => setTaskCompleted({ plan: original, taskId: "step-1", userId: "client", completed: true, now: new Date("invalid") }));
  const updated = setTaskCompleted({ plan: original, taskId: "step-1", userId: "client", completed: true, now });
  fails("NO_CHANGE", () => setTaskCompleted({ plan: updated, taskId: "step-1", userId: "client", completed: true, now }));
  fails("INVALID_TIME", () => setTaskCompleted({ plan: updated, taskId: "step-1", userId: "manager", completed: false, now: new Date("2026-11-30T00:00:00Z") }));
});

test("les parcours invalides ne peuvent être utilisés", () => {
  const original = plan();
  fails("INVALID_INPUT", () => canViewPlan({ ...original, managerIds: [] }, "client"));
  fails("INVALID_INPUT", () => canViewPlan({ ...original, tasks: [original.tasks[0], original.tasks[0]] }, "client"));
  fails("INVALID_INPUT", () => canViewPlan({ ...original, tasks: [{ ...original.tasks[0], completedBy: "client" }] }, "client"));
  fails("INVALID_INPUT", () => createPlan({ id: "x", kind: "other", subjectId: "client", managerIds: ["manager"], tasks: [], actorId: "manager" }));
});
