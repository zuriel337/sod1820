// The one public activity reader (research_pulse_2029, TI) with a window that adapts (ZURIEL 21.11.2026):
// the shortest window (24h -> 7d -> 30d) that has real lists above the privacy floor is shown, and named.
// No zero is invented and no empty block is drawn; nothing here is a person count (TI v10).
import { supabase } from "./supabase.js";

export const PULSE_WINDOWS = Object.freeze([[24, "היממה האחרונה", "יממה"], [168, "השבוע האחרון", "שבוע"], [720, "החודש האחרון", "חודש"]]);
const cache = new Map();

export function readResearchPulse(hours) {
  if (!cache.has(hours)) {
    cache.set(hours, supabase.rpc("research_pulse_2029", { p_hours: hours }).then(({ data, error }) => {
      // PGRST202/404 (reader not applied yet) or 42501: the caller shows "unavailable", never an old-wall fallback.
      if (error) throw error;
      return data;
    }).catch(error => { cache.delete(hours); throw error; }));
  }
  return cache.get(hours);
}

export function pulseUsable(d) {
  return Boolean(d && d.version === 1 && d.state !== "refreshing");
}

export function pulseRich(d) {
  if (!pulseUsable(d)) return false;
  // d.computed is only a masked total (never a list of values), so it does not make a window "rich"
  return Boolean(d.numbers?.length || d.content?.length || d.phrases?.length);
}

// First window with real lists; otherwise the widest usable one (its totals/crawlers/added are still real).
export async function readAdaptivePulse(read = readResearchPulse) {
  let widest = null;
  for (const [hours, label] of PULSE_WINDOWS) {
    let d;
    try { d = await read(hours); } catch { continue; }
    if (!pulseUsable(d)) continue;
    widest = { data: d, hours, label };
    if (pulseRich(d)) return widest;
  }
  return widest;
}

export const pulseCount = n => Number.isSafeInteger(n) && n > 0 ? n.toLocaleString("he-IL") : null;

// ZURIEL 29.11.2026: the public sees how strong an item is, never how many times it was opened; the exact count is for the administrator.
// The level is the item's place in its own list (the top third "הכי הרבה", the middle "בינוני", the rest "פחות"): no count leaves the list.
export const PULSE_LEVELS_2029 = Object.freeze([["high", "הכי הרבה"], ["mid", "בינוני"], ["low", "פחות"]]);
export function pulseLevels2029(items, count = x => x.events) {
  const ranked = [...items].sort((a, b) => count(b) - count(a));
  const n = ranked.length;
  return new Map(ranked.map((x, i) => [x, PULSE_LEVELS_2029[n < 3 ? 0 : Math.min(2, Math.floor((i * 3) / n))]]));
}
// The numbers whose pages were opened most recently first (ZURIEL 29.11.2026), among those above the privacy floor (traffic_intelligence_law).
// The widest window (30 days) for the "recently opened" lists (ZURIEL 29.11.2026: "שלא יראה רק אחד"): the privacy floor is per number, so the
// shortest window usually holds one number; the 30-day list, newest first, is the same reader with more numbers and real hour-level recency.
export const RECENT_NUMBERS_HOURS = 720;
export const RECENT_NUMBERS_LABEL = (PULSE_WINDOWS.find(([hours]) => hours === RECENT_NUMBERS_HOURS) || [0, "החודש האחרון"])[1];
export const readRecentNumbersPulse = (read = readResearchPulse) => read(RECENT_NUMBERS_HOURS).then(data => pulseUsable(data) ? { data, hours: RECENT_NUMBERS_HOURS, label: RECENT_NUMBERS_LABEL } : null);
export const recentNumbers2029 = numbers => [...(Array.isArray(numbers) ? numbers : [])].sort((a, b) => (Date.parse(b.last_at || 0) || 0) - (Date.parse(a.last_at || 0) || 0) || b.events - a.events);
