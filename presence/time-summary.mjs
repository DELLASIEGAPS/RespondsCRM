const BREAK_STARTS = { lunch_start: "lunchMs", break_start: "breakMs" };

export function summarizeTime(events, now) {
  if (!Array.isArray(events) || !Number.isFinite(now)) throw new Error("Horodatage ou journal invalide.");
  if (!events.length) return { elapsedMs: 0, workMs: 0, lunchMs: 0, breakMs: 0 };
  let start = null;
  let previous = null;
  let end = null;
  let pauseStart = null;
  let pauseType = null;
  const totals = { elapsedMs: 0, workMs: 0, lunchMs: 0, breakMs: 0 };
  for (const event of events) {
    const at = Date.parse(event.at);
    if (!Number.isFinite(at) || (previous !== null && at < previous) || end !== null) {
      throw new Error("Chronologie de pointage invalide.");
    }
    if (event.type === "arrival" && start === null) {
      start = at;
    } else if (start !== null && BREAK_STARTS[event.type] && pauseStart === null) {
      pauseStart = at;
      pauseType = BREAK_STARTS[event.type];
    } else if (event.type === "resume" && pauseStart !== null) {
      totals[pauseType] += at - pauseStart;
      pauseStart = null;
      pauseType = null;
    } else if (event.type === "departure" && start !== null && pauseStart === null) {
      end = at;
    } else {
      throw new Error("Séquence de pointage invalide.");
    }
    previous = at;
  }
  const until = end ?? now;
  if (until < previous) throw new Error("L’horloge de cet appareil a reculé ; réinitialisez la démonstration.");
  if (pauseStart !== null) totals[pauseType] += until - pauseStart;
  totals.elapsedMs = until - start;
  totals.workMs = totals.elapsedMs - totals.lunchMs - totals.breakMs;
  return totals;
}

export function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) throw new Error("Durée invalide.");
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours} h ${String(minutes).padStart(2, "0")} min ${String(seconds % 60).padStart(2, "0")} s`;
}
