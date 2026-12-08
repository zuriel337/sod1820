// Runtime incidents in the public build (ZURIEL 8.12.2026). Since the public cutover a render error, a window error and an unhandled rejection
// were only written to the visitor's own console (tracking.js), so a page that failed for every visitor was invisible to the measurement
// (the last runtime_error event is from 4.11.2026). This module sends the same incident through the existing path: emit() -> the closed
// app_health family -> ingest_event. Nothing new: no collector, no store, no queue, no AI.
// Privacy: the message, the stack, the component stack, the address with its query, any identity and any typed text NEVER leave the browser.
// Only two tokens from closed sets travel: a reason class (derived from the error's name) and the stage where it happened. The route label is
// the public family label that emit() already produces for every other event; a private route is not measured at all.
// Lazy: imported only when an incident happens (nothing runs in normal browsing). Bounded: the same incident class at most once per page
// load, at most 6 per page load, at most 3 per minute.
import { emit } from "./events.js";
import { registerAppHealthSpec2029 } from "./publicReadingAppHealthSpec2029.js";

export const INCIDENT_REASONS = Object.freeze(["chunk_error", "type_error", "reference_error", "range_error", "syntax_error", "network", "render_error", "unknown"]);
export const INCIDENT_STAGES = Object.freeze(["render", "runtime", "promise"]);
const STAGE_BY_KIND = Object.freeze({ error_boundary: "render", window_error: "runtime", unhandled_rejection: "promise" });
const CHUNK = /Loading chunk|ChunkLoadError|dynamically imported module|Importing a module script failed|error loading dynamically/i;

// A closed reason class from the error's NAME and the well-known chunk wording; the message itself is only matched, never kept.
export function incidentReason(name, message) {
  if (CHUNK.test(String(message || "")) || /^ChunkLoadError$/.test(String(name || ""))) return "chunk_error";
  switch (String(name || "")) {
    case "TypeError": return String(message || "").startsWith("Failed to fetch") || /NetworkError|Load failed/.test(String(message || "")) ? "network" : "type_error";
    case "ReferenceError": return "reference_error";
    case "RangeError": return "range_error";
    case "SyntaxError": return "syntax_error";
    case "Error": return "render_error";
    default: return "unknown";
  }
}

let total = 0, windowStart = 0, inWindow = 0;
const seen = new Set();
export function resetAppHealthForTest() { total = 0; windowStart = 0; inWindow = 0; seen.clear(); }

// kind: the incident source ("error_boundary" | "window_error" | "unhandled_rejection"); meta: { name, message } (read, never forwarded).
export function reportAppHealthIncident2029(kind, meta = {}, now = Date.now()) {
  try {
    const stage = STAGE_BY_KIND[kind];
    if (!stage) return false;
    const reason = incidentReason(meta?.name, meta?.message);
    const key = reason + "|" + stage;
    if (seen.has(key) || total >= 6) return false;
    if (now - windowStart >= 60000) { windowStart = now; inWindow = 0; }
    if (inWindow >= 3) return false;
    seen.add(key); total += 1; inWindow += 1;
    registerAppHealthSpec2029();
    emit("app_health", "runtime_error", { props: { reason, stage } });
    return true;
  } catch { return false; }
}
