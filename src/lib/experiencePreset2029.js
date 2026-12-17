import { useSyncExternalStore } from "react";

// 2029 experience mode store (ZURIEL 337, 17.12.2026): "royal" (default, art-led) and "observatory" (research-led, quieter).
// EXTEND_EXISTING: the same pattern as themePreset2029.js (own storage key, own document attribute, a tiny external store). It is
// independent of the lighting preset (Day / Parchment / Night) and of the layout mode, and it only changes presentation: it never
// triggers a calculation, a navigation or a model request, and it never changes a route, a title, a canonical or a result.
// Stored locally only (anonymous by default). A signed-in cloud copy needs an owner decision and an approved SQL step; none exists here.

export const EXPERIENCE_MODES = Object.freeze(["royal", "observatory"]);
export const EXPERIENCE_STORAGE_KEY_2029 = "sod2029:experience-mode";
export const EXPERIENCE_ATTRIBUTE_2029 = "data-experience-2029";

const valid = (value) => (EXPERIENCE_MODES.includes(value) ? value : null);
const storage = () => { try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; } };
const read = () => { try { return valid(storage()?.getItem(EXPERIENCE_STORAGE_KEY_2029)) || "royal"; } catch { return "royal"; } };

let mode = "royal";
const subs = new Set();

// The Observatory layer is a separate stylesheet, fetched only when the visitor chooses it (keeps the eager CSS budget untouched).
let observatoryLoaded = false;
function loadObservatoryLayer() {
  if (observatoryLoaded || typeof document === "undefined") return;
  observatoryLoaded = true;
  import("../components/experience2029/experienceObservatory2029.css").catch(() => { observatoryLoaded = false; });
}

function emit() {
  try { document.documentElement.setAttribute(EXPERIENCE_ATTRIBUTE_2029, mode); } catch { /* no document */ }
  if (mode === "observatory") loadObservatoryLayer();
  subs.forEach((fn) => fn());
}

if (typeof document !== "undefined") { mode = read(); emit(); }

export function setExperienceMode(value) {
  mode = valid(value) || "royal";
  try { storage()?.setItem(EXPERIENCE_STORAGE_KEY_2029, mode); } catch { /* storage unavailable: the default applies */ }
  emit();
}

export function getExperienceMode() { return mode; }
function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
export function useExperienceMode() { return useSyncExternalStore(subscribe, () => mode, () => "royal"); }
