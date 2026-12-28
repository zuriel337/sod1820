import { useSyncExternalStore } from "react";

// 2029 experience mode store (ZURIEL 337, 17.12.2026): "royal" (default, art-led) and "observatory" (research-led, quieter).
// EXTEND_EXISTING: the same pattern as themePreset2029.js (own storage key, own document attribute, a tiny external store). It is
// independent of the lighting preset (Day / Parchment / Night) and of the layout mode, and it only changes presentation: it never
// triggers a calculation, a navigation or a model request, and it never changes a route, a title, a canonical or a result.
// Stored on the device. For a signed-in account displayAccount.js carries the choices to the account and to its other devices.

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

// The lockup position is independent of lighting and the research view.
const crownKey = import.meta.env?.VITE_ROYAL_FOUNDATION_PREVIEW === 'true' ? 'sod2029:crown-position:preview13' : 'sod2029:crown-position';
function readCrown(){
  try { const v=Number(storage()?.getItem(crownKey));return [1,2,3].includes(v)?v:3 }
  catch { return 3 }
}
let crownPosition=readCrown();
export function setCrownPlacement(value){
  crownPosition=[2,3].includes(value)?value:1;
  try { storage()?.setItem(crownKey,String(crownPosition)) } catch { /* session only */ }
  subs.forEach(fn=>fn());
}
export function useCrownPlacement(){
  return useSyncExternalStore(subscribe,()=>crownPosition,()=>3);
}

// Local presentation only. Keep browser preferences independent of the palette,
// research context, account and crown, including when storage is disabled.
const displayKey = "sod2029:display";
const defaults = Object.freeze({ text: "normal", contrast: false, motion: false, opaque: false, reading: false, layout: "auto", pinned: false, quality: "auto" });
const choices = { quality: ["auto","full","fast"], text: ["normal","large","larger"], layout: ["auto","browse","read","research","focus"] };
function allowed(key, value) {
  return Object.hasOwn(defaults, key) && (choices[key] ? choices[key].includes(value) : typeof value === "boolean");
}
let display = { ...defaults };
function applyDisplay() {
  if (typeof document === "undefined") return;
  for (const [key, value] of Object.entries(display)) {
    const attr = "data-s29-" + key;
    if (value === defaults[key]) document.documentElement.removeAttribute(attr);
    else document.documentElement.setAttribute(attr, String(value));
  }
}
try {
  const saved = JSON.parse(storage()?.getItem(displayKey) || "{}");
  for (const key of Object.keys(defaults)) if (allowed(key, saved?.[key])) display[key] = saved[key];
  // 20.3.1 exposed two switches for the same reading layout.
  if (display.layout === "read") { display.reading = true; display.layout = "auto"; }
} catch { /* Invalid settings use defaults. */ }
applyDisplay();
export function setDisplayPreference(key, value) {
  if (!allowed(key, value) || (display[key] === value && !(key === "layout" && display.reading))) return;
  display = { ...display, [key]: value };
  if (key === "layout") display.reading = false;
  persistDisplay();
}
export function resetDisplayPreferences() {
  display = { ...defaults };
  setCrownPlacement(3);
  setExperienceMode("royal");
  persistDisplay();
}
function persistDisplay() {
  try { storage()?.setItem(displayKey, JSON.stringify(display)); } catch { /* session only */ }
  applyDisplay();
  subs.forEach(fn => fn());
}
export { subscribe as onDisplayChange };
export const storedDisplay = () => ({ ...display, experience: mode, crown: crownPosition });
export function useDisplayPreferences() {
  return useSyncExternalStore(subscribe, () => display, () => defaults);
}
