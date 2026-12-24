// The one family of royal gauges (ZURIEL 337, 24.12.2026) · the numbers. Pure functions: no network, no clock of their own, nothing stored.
// A gauge draws only what a public reader answered (research_pulse_2029, and research_findings_v1 / research_findings_list_v1 / community_rhythm_v1 of #1808).
// A part without data is null and its gauge is not offered: never a zero that nobody measured, never a trend that nobody compared.
import { pulseUsable, recentNumbers2029 } from "../../lib/researchPulse2029.js";
import { BEHAVIOUR_FLOOR, halfWeekTrends } from "../../lib/weeklyTrend2029.js";

const whole = n => (Number.isSafeInteger(n) && n >= 0 ? n : null);
export const he = n => Number(n).toLocaleString("he-IL");
const DAY = /^\d{4}-\d\d-\d\d$/;
const addDays = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export const DAY_NAMES = Object.freeze(["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"]);
export const MONTH_NAMES = Object.freeze(["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"]);

/** What people did on the site in the last seven days (or the last 24 hours). Every compute event comes from one of the calculators, so it is a search in a calculator. Events, never people; under the privacy floor there is no figure at all. */
const ACTIVITY = Object.freeze({
  computes: { label: "חיפושים במחשבונים", trend: "compute" },
  els_searches: { label: "חיפושים בצופן", trend: null },
});
export function activityFacts(pulse, key = "computes", hours = 168) {
  const spec = ACTIVITY[key];
  if (!spec || !pulseUsable(pulse) || pulse.hours !== hours) return null;
  const floor = whole(pulse.threshold?.events) || BEHAVIOUR_FLOOR, value = whole(pulse.totals?.human?.[key]);
  if (value === null || value < floor) return null;
  // The server's own two halves of the same week. They must add up to the figure beside them, otherwise they are about something else.
  const halves = spec.trend ? halfWeekTrends(pulse).find(t => t.key === spec.trend) : null;
  const same = halves && halves.recent + halves.earlier === value ? { recent: halves.recent, earlier: halves.earlier, dir: halves.dir, pct: halves.pct } : null;
  return { key, label: spec.label, value, halves: same, latestAt: Number.isFinite(Date.parse(pulse.latest_event)) ? pulse.latest_event : null };
}

/** The searches of the week, the main figure of the site (ZURIEL 337, 24.12.2026): the calculators and the cipher, side by side. Both are whole and separate, so they share one arc. */
export function searchFacts(pulse, today = null) {
  const calc = activityFacts(pulse, "computes"), els = activityFacts(pulse, "els_searches");
  if (!calc || !els) return null;
  const day = key => activityFacts(today, key, 24)?.value ?? null;
  return { total: calc.value + els.value, calc: { value: calc.value, today: day("computes") }, els: { value: els.value, today: day("els_searches") } };
}

/** The findings of the site, of one number or of one researcher, from findingsModel(). Five stages (independent) and four approval states (exclusive). */
export function findingFacts(model) {
  if (!model || !model.findings || !Array.isArray(model.stages)) return null;
  const by = Object.fromEntries(model.stages.map(s => [s.id, s.count])), total = model.findings;
  if (by.research + model.partly + model.awaiting + model.noReview !== total) return null;
  return { total, scope: model.scope, ref: model.ref, latestAt: model.latestAt, stages: model.stages, approved: by.research, published: by.promo,
    states: [{ id: "approved", label: "אושרו", count: by.research }, { id: "partly", label: "אושרו חלקית", count: model.partly },
      { id: "awaiting", label: "ממתינים", count: model.awaiting }, { id: "none", label: "ללא החלטה רשומה", count: model.noReview }] };
}

/** Whole days, oldest first. The reader answers for every day after `after`, so a day it does not name had no approved message. */
export function dayFacts(rhythm, count = 42) {
  if (rhythm?.version !== 1 || !DAY.test(rhythm.after || "") || !DAY.test(rhythm.through || "") || rhythm.through <= rhythm.after) return null;
  const out = [];
  for (let d = rhythm.through; out.length < count && d > rhythm.after; d = addDays(d, -1)) out.unshift({ d, n: whole(rhythm.cal?.[d] ?? 0) });
  return out.length >= 7 && out.every(x => x.n !== null) && out.some(x => x.n) ? out : null;
}
export const weekday = day => new Date(day + "T00:00:00Z").getUTCDay();

/** Sunday first, each day of the last seven once. */
export function weekFacts(days) {
  if (!days || days.length < 7) return null;
  const last = days.slice(-7), today = last[6].d;
  return last.some(x => x.n) ? last.map(x => ({ ...x, day: weekday(x.d), today: x.d === today })).sort((a, b) => a.day - b.day) : null;
}

/** 7 days × 24 hours, Israel time. Fewer than 100 messages say nothing about an hour. */
export function clockFacts(rhythm) {
  const grid = rhythm?.hours;
  if (rhythm?.version !== 1 || grid?.length !== 7 || !grid.every(r => r?.length === 24 && r.every(n => whole(n) !== null))) return null;
  const hours = Array.from({ length: 24 }, (_, h) => grid.reduce((s, r) => s + r[h], 0)), total = hours.reduce((a, b) => a + b, 0);
  return total < 100 || total !== rhythm.total ? null : { hours, grid, total, peak: hours.indexOf(Math.max(...hours)), after: rhythm.after, through: rhythm.through };
}

const months = (from, to) => { const out = []; let [y, m] = from.split("-").map(Number); const end = to.slice(0, 7);
  for (;;) { const key = `${y}-${String(m).padStart(2, "0")}`; out.push(key); if (key >= end || out.length > 120) return out; if (++m > 12) { m = 1; y += 1; } } };
/** The months in which the findings of one number were recorded. Only from a complete list: a first page is not a history. */
export function monthFacts(list, now) {
  if (!list || list.next !== null || !list.items.length || list.items.length !== list.findings) return null;
  const at = list.items.map(i => i.at?.slice(0, 7)).filter(Boolean).sort();
  if (at.length !== list.items.length || at.length < 3) return null;
  const out = months(at[0], String(now || at.at(-1))).map(m => ({ m, n: at.filter(x => x === m).length }));
  return out.length >= 2 ? out : null;
}
export const monthLabel = key => `${MONTH_NAMES[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`;

/** Which gauges have something true to show, in the order the screen asks for them (its own gauge first). */
export const GAUGE_FORMS = Object.freeze([
  { id: "searches", name: "חיפושים", needs: f => f.searches },
  { id: "ring", name: "מד טבעתי", needs: f => f.findings },
  { id: "pulse", name: "דופק חי", needs: f => f.days },
  { id: "trend", name: "מגמה", needs: f => f.months || f.activity?.halves },
  { id: "clock", name: "שעון פעילות", needs: f => f.clock },
  { id: "stages", name: "התפתחות המחקר", needs: f => f.findings },
  { id: "figure", name: "מספר", needs: f => f.activity },
  { id: "week", name: "נרות השבוע", needs: f => f.week },
  { id: "states", name: "מצב האישור", needs: f => f.findings },
]);
export const formsFor = (facts, allowed = GAUGE_FORMS.map(g => g.id)) => [...new Set(allowed)].map(id => GAUGE_FORMS.find(g => g.id === id)).filter(g => g && Boolean(g.needs(facts)));

/** The canonical seat of every gauge: what stands at the top of a screen, and what opens behind it. `reads` answer the top line; `more` is read only when it is opened.
 *  The site as a whole speaks first about its searches. The rhythm of the community leads only in the community. */
export const GAUGE_SCREENS = Object.freeze({
  calculator: { top: "figure", deep: ["trend", "searches"], activity: "computes", reads: ["pulse"], more: ["today"] },
  number: { top: "ring", deep: ["stages", "states", "trend"], reads: ["findings", "list"], scope: "number" },
  els: { top: "figure", deep: ["searches"], activity: "els_searches", reads: ["pulse"], more: ["today"] },
  home: { top: "searches", deep: ["trend", "stages", "pulse"], activity: "computes", reads: ["pulse"], more: ["today", "findings", "rhythm"], scope: "all" },
  now: { top: "searches", deep: ["trend", "pulse"], activity: "computes", reads: ["pulse"], more: ["today", "rhythm"] },
  world: { top: "stages", deep: ["states", "ring"], reads: ["findings"], scope: "all" },
  community: { top: "clock", deep: ["week", "pulse"], reads: ["rhythm"] },
  researcher: { top: "stages", deep: ["states", "ring"], reads: ["findings"], scope: "researcher" },
});

/** What the weekly line of the site already told and a drawing cannot: the numbers opened most recently (never a count) and the cipher searches of the week. */
export function pulseAside(pulse) {
  if (!pulseUsable(pulse)) return null;
  const numbers = recentNumbers2029(Array.isArray(pulse.numbers) ? pulse.numbers : []).map(x => x?.n).filter(n => Number.isSafeInteger(n) && n > 0).slice(0, 6), els = activityFacts(pulse, "els_searches");
  return numbers.length || els ? { numbers, els: searchFacts(pulse) ? null : els } : null;
}
export function gaugeFacts({ screen, pulse = null, findings = null, list = null, rhythm = null, today = null, now = null }) {
  const spec = GAUGE_SCREENS[screen], days = dayFacts(rhythm);
  return { searches: searchFacts(pulse, today), activity: spec?.activity ? activityFacts(pulse, spec.activity) : null, findings: findingFacts(findings), days, week: weekFacts(days), clock: clockFacts(rhythm), months: monthFacts(list, now),
    aside: spec?.reads.includes("pulse") && spec.activity === "computes" ? pulseAside(pulse) : null };
}

const pct = (a, b) => Math.round(a / b * 100);
/** One plain sentence per gauge: what a screen reader hears, and what stands under the drawing. */
export function gaugeSentence(form, f) {
  const x = f.findings, a = f.activity;
  if (form === "searches") return `${he(f.searches.total)} חיפושים ב־7 הימים האחרונים: ${he(f.searches.calc.value)} במחשבונים ו־${he(f.searches.els.value)} בצופן`;
  if (form === "ring") return `${he(x.approved)} מתוך ${he(x.total)} ממצאים אושרו מחקרית`;
  if (form === "stages") { const [all, calc, research, tree, promo] = x.stages.map(s => he(s.count)); return `נקלטו ${all} ממצאים. החישוב אומת ב־${calc}, אושרו מחקרית ${research}, שולבו בעץ ${tree} ופורסמו ${promo}`; }
  if (form === "states") return x.states.filter(s => s.count).map(s => `${he(s.count)} ${s.label}`).join(", ");
  if (form === "figure") return `${he(a.value)} ${a.label} ב־7 הימים האחרונים`;
  if (form === "pulse") { const t = f.days.at(-1), sum = f.days.slice(-7).reduce((s, d) => s + d.n, 0); return `${he(sum)} הודעות בקהילה ב־7 הימים האחרונים, מהן ${he(t.n)} היום`; }
  if (form === "week") { const max = Math.max(...f.week.map(d => d.n)), top = f.week.filter(d => d.n === max).map(d => (d.today ? "היום" : `יום ${DAY_NAMES[d.day]}`)); return `${he(f.week.reduce((s, d) => s + d.n, 0))} הודעות בקהילה השבוע. ${top.length > 1 ? "הימים הפעילים ביותר" : "היום הפעיל ביותר"}: ${top.join(" ו")}`; }
  if (form === "clock") return `השעה הפעילה ביותר בקהילה: ${f.clock.peak}:00`;
  if (f.months) { const top = [...f.months].sort((p, q) => q.n - p.n)[0]; return `${he(top.n)} ממצאים נרשמו ב${monthLabel(top.m)}, החודש העמוס ביותר`; }
  const h = a.halves; return `${he(h.recent)} ${a.label} בחצי השבוע האחרון, מול ${he(h.earlier)} בחצי השבוע שלפניו`;
}
/** What is counted, in the reader's words. It stands in the open panel, beside the drawing it explains. */
export function gaugeNote(form, f) {
  if (form === "searches") return "כל חישוב במחשבונים וכל חיפוש בצופן נספרים פעם אחת. נספרות פעולות, לא אנשים.";
  if (form === "ring") return f.findings.states[1].count ? `הקשת המלאה היא ממצאים שאושרו. הקשת הדקה היא ${he(f.findings.states[1].count)} ממצאים שרק חלק מהראיות שלהם אושרו.` : `הקשת המלאה היא ממצאים שאושרו, ${pct(f.findings.approved, f.findings.total)}% מהם.`;
  if (form === "stages") return "כל עמוד נמדד לבדו מול כל מה שנקלט, ולכן אין לחבר ביניהם.";
  if (form === "states") return "כל ממצא נספר פעם אחת, במצב אחד.";
  if (form === "figure") return "נספרות פעולות, לא אנשים.";
  if (form === "pulse") return `כל פעימה היא יום אחד. ${he(f.days.length)} הימים האחרונים, עד היום.`;
  if (form === "week") return "נר כבוי הוא יום בלי הודעות. היום הנוכחי נמדד עד עכשיו.";
  if (form === "clock") return `${he(f.clock.total)} הודעות, לפי שעון ישראל.`;
  return f.months ? "לפי התאריך שבו כל ממצא נרשם. החודש הנוכחי עוד לא הסתיים." : "שני חצאים של אותו שבוע, בני שלושה ימים וחצי כל אחד.";
}
