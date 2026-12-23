// Resume state for guidance. Presentation/learning only: no truth, research or account state.
// EXTENDS src/lib/entryLearn2029.js (surface familiarity) with lesson position and an explicit guest collection.
import { markSurfaceFamiliarity } from "../entryLearn2029.js";

const KEY = "sod_guide_2029_v1";
const MAX_FOUND = 24;

const empty = () => ({ v: 1, lessons: {}, found: [], seen: {} });
let memory = empty(); // private mode / sandboxed preview: the session still resumes within the tab

export function readGuide() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...empty(), ...JSON.parse(raw) };
  } catch { return memory; }
  return memory;
}

function write(state) {
  memory = state;
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* presentation state only */ }
  window.dispatchEvent(new CustomEvent("sod:guide-progress"));
  return state;
}

export function saveLesson(id, step, status, returnTo) {
  const s = readGuide();
  const prev = s.lessons[id] || {};
  return write({ ...s, lessons: { ...s.lessons, [id]: { step, status, at: Date.now(), returnTo: returnTo ?? prev.returnTo ?? null } } });
}

export function markSeen(roomId) {
  const s = readGuide();
  if (s.seen[roomId]) return s;
  markSurfaceFamiliarity(roomId, "complete");
  return write({ ...s, seen: { ...s.seen, [roomId]: Date.now() } });
}

// Explicit only: called from a button the person pressed. Nothing is published or sent anywhere.
export function keepFinding(item) {
  const s = readGuide();
  const found = [{ ...item, at: Date.now() }, ...s.found.filter(f => f.key !== item.key)].slice(0, MAX_FOUND);
  return write({ ...s, found });
}

export function dropFinding(key) {
  const s = readGuide();
  return write({ ...s, found: s.found.filter(f => f.key !== key) });
}

export function resetGuide() {
  return write(empty());
}
