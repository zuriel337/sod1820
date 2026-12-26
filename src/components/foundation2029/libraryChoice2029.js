// OWNER PREVIEW ONLY · the owner's picks in the library, in this browser only. One store for the census and for the behaviours, so one button copies them all.
import { useSyncExternalStore } from "react";
import CENSUS from "../../../docs/reviews/royal-foundation-library-337-20261223/census.json";
import { STATE_CHOICES } from "./stateChoices2029.js";
import { BEHAVIOURS } from "../experience2029/royalFoundationRegistry2029.js";

const KEY = "sod2029:library-choice", listeners = new Set();
let picks = null;
const read = () => { if (!picks) { try { picks = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { picks = {}; } } return picks; };
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
// Pressing the chosen one again clears it.
export function choose(id, value) {
  const next = { ...read() };
  if (next[id] === value) delete next[id]; else next[id] = value;
  picks = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is optional */ }
  listeners.forEach(fn => fn());
}
export const useChoices = () => useSyncExternalStore(subscribe, read, read);
export const behaviourKey = id => `behaviour:${id}`;
const NAMES = [...STATE_CHOICES.map(item => [`state:${item.id}`, item.name]), ...BEHAVIOURS.map(item => [behaviourKey(item.id), `התנהגות, ${item.name}`]), ...CENSUS.map(item => [item.id, item.name])];
export async function copyChoices() {
  const mine = read();
  try { await navigator.clipboard.writeText(NAMES.filter(([id]) => mine[id]).map(([id, name]) => `${name}: ${mine[id]}`).join("\n")); return "הועתק. אפשר להדביק לי בשיחה."; }
  catch { return "ההעתקה נחסמה בדפדפן הזה."; }
}
