// The one public activity reader (research_pulse_2029, TI) with a window that adapts (ZURIEL 21.11.2026):
// the shortest window (24h -> 7d -> 30d) that has real lists above the privacy floor is shown, and named.
// No zero is invented and no empty block is drawn; nothing here is a person count (TI v10).
import { supabase } from "./supabase.js";

export const PULSE_WINDOWS = Object.freeze([[24, "היממה האחרונה", "יממה"], [168, "השבוע האחרון", "שבוע"], [720, "החודש האחרון", "חודש"]]);
// The answer is kept while it is the newest that the server can have, and then it is read again (ZURIEL 337, 29.12.2026: the figures of "עכשיו" stood still, because the first answer was
// kept for as long as the tab lived). The server computes 24h and 168h every ten minutes, 720h every hour, and the trends of 336h once a day; asking more often brings the same figures.
const MIN = 60000, PERIOD = Object.freeze({ 24: 10 * MIN, 168: 10 * MIN, 336: 60 * MIN, 720: 60 * MIN }), MARGIN = 45000;
const kept = new Map(), listeners = new Map();
const periodOf = hours => PERIOD[hours] || 10 * MIN;
// The privacy floor (10 actions, 5 visitors) is kept by the server on the whole class of `totals`, not on each measure in it, while every row of `activity` passed it alone. A measure without
// such a row may be the work of a few people, so its figure is not handed on to any room (audit, 29.12.2026). The answer of the server itself waits for its own correction.
const FLOORED = Object.freeze({ computes: a => a.surface === "activity_2029" && a.event_type === "compute", els_searches: a => a.surface === "els" });
function floored(d) {
  const human = d?.totals?.human;
  if (!human || !Array.isArray(d.activity)) return d;
  const rows = [...d.activity];
  const masked = Object.keys(FLOORED).filter(key => human[key] != null && !rows.some(FLOORED[key]));
  return masked.length ? { ...d, totals: { ...d.totals, human: { ...human, ...Object.fromEntries(masked.map(key => [key, null])) } } } : d;
}
const good = d => Boolean(d && d.state !== "refreshing");
const backoff = misses => Math.min(MIN * 2 ** Math.max(0, misses - 1), 10 * MIN);
// When a newer answer can be there. The server's own time decides; a device whose clock is wrong falls back to the time of the reading.
function dueAt(hours, entry) {
  if (entry.misses) return entry.at + backoff(entry.misses);
  const period = periodOf(hours), age = entry.at - Date.parse(entry.data?.computed_at || "");
  return entry.at + (age >= -MIN && age <= period + MIN ? Math.max(MIN, period - age + MARGIN) : period + MARGIN);
}

export function readResearchPulse(hours) {
  const entry = kept.get(hours);
  if (entry?.job) return entry.job;
  if (entry && Date.now() < dueAt(hours, entry)) return Promise.resolve(entry.data);
  const next = { ...entry }, done = (data, missed) => { kept.set(hours, { data, at: Date.now(), misses: missed ? (entry?.misses || 0) + 1 : 0 }); return data; };
  next.job = Promise.resolve(supabase.rpc("research_pulse_2029", { p_hours: hours })).then(({ data, error }) => {
    // PGRST202/404 (reader not applied yet) or 42501: the caller shows "unavailable", never an old-wall fallback.
    if (error) throw error;
    // A busy server, or the same answer again: what is already here stays, and the next question waits longer.
    const busy = !good(data), same = Boolean(entry?.data?.computed_at && entry.data.computed_at === data?.computed_at);
    return done((busy && good(entry?.data)) || same ? entry.data : floored(data), busy || same);
  }).catch(error => { if (entry?.data) return done(entry.data, true); kept.delete(hours); throw error; });
  kept.set(hours, next);
  return next.job;
}

/** Follow one window: the answer now, and every newer one while someone looks. One timer and one request for all who listen; a hidden tab asks for nothing, and asks once when it is seen again.
 *  `listener(data)` hears only a new answer; `listener(null, error)` only when there is none at all. Returns the way to stop. */
export function watchResearchPulse(hours, listener) {
  let group = listeners.get(hours);
  if (!group) {
    group = { all: new Set(), timer: null, last: undefined, fails: 0 };
    const mine = group, page = typeof document === "undefined" ? null : document;
    const plan = () => {
      clearTimeout(mine.timer); mine.timer = null;
      const entry = kept.get(hours);
      if (!mine.all.size || page?.hidden) return;
      mine.timer = setTimeout(ask, entry && !entry.job ? Math.max(1000, dueAt(hours, entry) - Date.now()) : backoff(mine.fails)); mine.timer?.unref?.();
    };
    const ask = () => readResearchPulse(hours).then(data => { mine.fails = 0; if (data !== mine.last) { mine.last = data; for (const f of [...mine.all]) f(data); } }, error => { mine.fails += 1; if (mine.last === undefined) for (const f of [...mine.all]) f(null, error); }).then(plan);
    const look = () => { if (page.hidden) plan(); else ask(); };
    page?.addEventListener("visibilitychange", look);
    Object.assign(group, { ask, stop: () => { clearTimeout(mine.timer); page?.removeEventListener("visibilitychange", look); listeners.delete(hours); } });
    listeners.set(hours, group);
  }
  group.all.add(listener);
  if (group.last !== undefined) { const { last } = group; Promise.resolve().then(() => { if (group.all.has(listener) && group.last === last) listener(last); }); }
  group.ask();
  return () => { group.all.delete(listener); if (!group.all.size) group.stop(); };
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
