// The one family of royal gauges (ZURIEL 337, 24.12.2026) · the numbers. Pure functions: no network, no clock of their own, nothing stored.
// A gauge draws only what a public reader answered (research_pulse_2029, and research_findings_v1 / research_findings_list_v1 / community_rhythm_v1 of #1808).
// A part without data is null and its gauge is not offered: never a zero that nobody measured, never a trend that nobody compared.
import { pulseUsable, recentNumbers2029 } from "../../lib/researchPulse2029.js";
import { BEHAVIOUR_FLOOR, halfWeekTrends } from "../../lib/weeklyTrend2029.js";
import { NOTES, awakeFacts, awakeOf, awakeSentence, awakeWhy, wallFacts } from "./awake2029.js";
import { GEM } from "../../lib/gematriaCore.js";
import { isRegularMethodIdentity } from "../../lib/research/methodIdentity.js";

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

/** How many different people calculated or searched the cipher in the window, and how many of them in the last hour. Only when the reader itself counted people: an event is never turned into
 *  a person here. The field is the proposal of supabase/proposed/researchers-count-337-20261225; until it is applied there is no such gauge. Fewer than five is no figure. */
export const PEOPLE_FLOOR = 5;
export function peopleFacts(pulse) {
  const people = pulseUsable(pulse) && pulse.hours === 168 ? pulse.researchers : null, value = whole(people?.window), hour = whole(people?.hour);
  if (value === null || value < PEOPLE_FLOOR) return null;
  return { value, hour: hour !== null && hour >= PEOPLE_FLOOR && hour <= value ? hour : null };
}

/** What people research: the numbers and the public expressions that 3 different people or more searched or opened in the last fourteen whole days, by place, never with a count or a name.
 *  The reader is research_pulse_2029(336), the proposal of supabase/proposed/public-research-trends-337-20261225; the reader of today answers 24 hours to that question, and then there is no gauge. */
export const TREND_HOURS = 336, TREND_FLOOR = 3;
const turnOfPlace = t => (t === 1 || t === -1 ? t : null);
export function trendFacts(answer) {
  if (!pulseUsable(answer) || answer.hours !== TREND_HOURS || !(whole(answer.floor) >= TREND_FLOOR)) return null;
  const list = (rows, key) => (Array.isArray(rows) ? rows : []).filter(r => key(r) && whole(r.place) >= 1).sort((a, b) => a.place - b.place);
  const numbers = list(answer.numbers, r => whole(r.n) > 0).map(r => ({ n: r.n, place: r.place, turn: turnOfPlace(r.turn) }));
  const phrases = list(answer.phrases, r => String(r.phrase || "").trim() && whole(r.value) > 0).map(r => ({ phrase: r.phrase.trim(), value: r.value, place: r.place, turn: turnOfPlace(r.turn) }));
  return numbers.length || phrases.length ? { numbers, phrases } : null;
}
export const trendName = x => x.phrase || he(x.n);
/** The place of one number among them, or null. */
export const trendPlace = (trends, value) => trends?.numbers.find(x => String(x.n) === String(value)) || null;

/** Every gematria calculation since the site began to record them. One total, as the reader gives it. */
export function totalFacts(pulse) {
  const value = pulseUsable(pulse) ? whole(pulse.history?.gematria_total) : null, since = String(pulse?.history?.gematria_since || "").slice(0, 7);
  return value >= 1000 && /^\d{4}-\d\d$/.test(since) ? { value, since } : null;
}
/** One turn of the thread is a round number of calculations, and the thread has at most six turns. */
export function turnOf(value) {
  for (let unit = 10; ; unit *= 10) for (const k of [1, 2, 5]) if (value / (unit * k) <= 6) return unit * k;
}

/** The latest published expressions, each with the light of its own letters. The value is the site's (ragil); the canonical letters must add up to it, and an expression that was found by another method is not shown under its regular value. */
export function wordFacts(rows, count = 12) {
  const seen = new Set(), out = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    const phrase = String(row?.phrase || "").trim().replace(/\s+/g, " "), value = whole(Number(row?.ragil));
    if (!phrase || !value || seen.has(phrase) || (row.other_method && !isRegularMethodIdentity(row.other_method))) continue;
    seen.add(phrase);
    const letters = phrase.split(" ").flatMap((word, k) => [...word].filter(c => GEM[c]).map((c, i) => ({ c, v: GEM[c], gap: k > 0 && i === 0 })));
    if (letters.length < 2 || letters.reduce((s, l) => s + l.v, 0) !== value) continue;
    out.push({ phrase, value, letters, at: Number.isFinite(Date.parse(row.created_at)) ? row.created_at : null });
    if (out.length >= count) break;
  }
  return out.length ? out : null;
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

/** The open research groups. The same drawings as the talk of the site, over their own messages; the days are whole, so no day is called today. */
export function groupFacts(answer) {
  const days = dayFacts(answer), list = (answer?.groups || []).filter(g => g?.id && whole(g.now) !== null && whole(g.before) !== null);
  if (!days || !list.length) return null;
  const sum = key => list.reduce((s, g) => s + g[key], 0);
  return { who: "בקבוצות המחקר", until: answer.through, list, now: sum("now"), before: sum("before"), days, week: weekFacts(days)?.map(d => ({ ...d, today: false })) || null, clock: clockFacts(answer) };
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

/** What was added to the site in the same week and what is published in it, as the pulse counts them: pieces of content, never people and never what somebody did. */
export function addedFacts(pulse) {
  if (!pulseUsable(pulse) || pulse.hours !== 168) return null;
  const some = n => whole(n) || null, out = { posts: some(pulse.added?.posts), messages: some(pulse.added?.community_messages), convergences: some(pulse.publications?.approved_convergences), ciphers: some(pulse.publications?.public_ciphers) };
  return Object.values(out).some(Boolean) ? out : null;
}

/** The changing measures of "עכשיו" (ZURIEL 337, 25.12.2026): what people research and what the palace added, one after the other. Every one stands on an answer that the window already has:
 *  the week's pulse, the trends, and the publications of the shared feed (`stream`). A measure without an answer is not in the round, and nothing is read for it.
 *  `press`: a depth of the family, or a source of the same window. */
export function nowMeasures(f, stream = {}) {
  const T = f?.trends, asked = T ? (T.numbers.length ? T.numbers : T.phrases) : [], top = asked[0], up = T ? [...T.numbers, ...T.phrases].filter(x => x.turn > 0 && x !== top) : [];
  const alone = top && asked.filter(x => x.place === 1).length === 1, h = f?.activity?.halves, a = f?.added, turn = x => (x.turn > 0 ? "בעלייה מהשבוע שעבר" : x.turn < 0 ? "בירידה מהשבוע שעבר" : "בשבועיים האחרונים");
  const figure = x => (x.phrase ? x.value : x.n), one = (id, name, form, value, label, under, more = {}) => ({ id, name, form, value, label, under, press: { depth: id }, ...more });
  const W = f?.awake?.list || [], shown = f?.wall?.rows.length ? f.wall.rows.filter(r => r.term).slice(0, 3).map(r => r.term) : [], awake = (x, id, name) => x && one(id, name, "awake", x.n, "מתעורר במציאות", awakeWhy(x), { leadAwake: x, press: { depth: "awake" } });
  const research = [
    awake(W[0], "awake", "מתעוררים במציאות"), awake(W[1], "awake2", "עוד מספר מתעורר"),
    shown.length && { id: "wall", name: "קיר החיפושים", form: "searches", value: null, label: "קיר החיפושים", under: `${f.wall.sample ? "לדוגמה: " : ""}${shown.join(", ")}`, press: { href: "/stats#wall" } },
    top && one("trends", "נחקרים", "trends", figure(top), alone ? "הנחקר ביותר" : "נחקר עכשיו", top.phrase ? `${top.phrase}, ${turn(top)}` : turn(top), { lead: top }),
    f?.searches && one("searches", "חיפושים", "searches", f.searches.total, "חיפושים השבוע", `${he(f.searches.calc.value)} במחשבונים ו־${he(f.searches.els.value)} בצופן`),
    up[0] && one("rising", "עולים", "trends", figure(up[0]), "בעלייה", up.length > 1 ? `ואחריו ${up.slice(1, 4).map(trendName).join(", ")}` : up[0].phrase || "מול השבוע שלפניו", { lead: up[0], press: { depth: "trends" } }),
    f?.people && one("people", "חוקרים", "people", f.people.value, "חקרו השבוע", f.people.hour ? `${he(f.people.hour)} מהם בשעה האחרונה` : "במחשבונים ובצופן"),
    h && one("trend", "קצב", "trend", h.recent, "חיפושים", `במחשבונים בחצי שבוע, קודם ${he(h.earlier)}`),
    f?.total && one("total", "מאז ההתחלה", "total", f.total.value, "חישובים", `בגימטריה, מאז ${monthLabel(f.total.since)}`),
  ], site = [
    stream.reality && { id: "reality", name: "זרם המציאות", image: stream.reality.thumb || null, form: "rays", rays: 1, value: null, label: "זרם המציאות", under: stream.reality.title, at: stream.reality.at, press: { source: stream.reality.source } },
    a?.messages && one("community", "קהילה", "rays", a.messages, a.messages === 1 ? "הודעה בקהילה" : "הודעות בקהילה", "בשבוע האחרון", { rays: a.messages, press: { href: "/community" } }),
    a?.posts && one("posts", "פוסטים", "rays", a.posts, a.posts === 1 ? "פוסט חדש" : "פוסטים חדשים", "בשבוע האחרון", { rays: a.posts, press: stream.posts ? { source: stream.posts } : { href: "/stats" } }),
    a?.convergences && one("published", "התכנסויות", "rays", a.convergences, "התכנסויות אושרו", a.ciphers ? `ופורסמו ${he(a.ciphers)} צפנים` : "ומוצגות באתר", { rays: a.convergences, press: { href: "/world" } }),
  ], out = [], R = research.filter(Boolean), S = site.filter(Boolean);
  for (let i = 0; i < Math.max(R.length, S.length); i++) { if (R[i]) out.push(R[i]); if (S[i]) out.push(S[i]); }
  return out;
}

export const PEOPLE_LIGHTS = 150;
/** Which gauges have something true to show, in the order the screen asks for them (its own gauge first). */
export const GAUGE_FORMS = Object.freeze([
  { id: "awake", name: "מתעוררים במציאות", needs: f => f.awake },
  { id: "trends", name: "הנחקרים ביותר", needs: f => f.trends },
  { id: "searches", name: "חיפושים", needs: f => f.searches },
  { id: "word", name: "גימטריות אחרונות", needs: f => f.words },
  { id: "people", name: "חוקרים", needs: f => f.people },
  { id: "total", name: "מאז ההתחלה", needs: f => f.total },
  { id: "ring", name: "מד טבעתי", needs: f => f.findings },
  { id: "pulse", name: "דופק חי", needs: f => f.days },
  { id: "trend", name: "מגמה", needs: f => f.months || f.activity?.halves },
  { id: "clock", name: "שעון פעילות", needs: f => f.clock },
  { id: "stages", name: "התפתחות המחקר", needs: f => f.findings },
  { id: "figure", name: "מספר", needs: f => f.activity },
  { id: "week", name: "נרות השבוע", needs: f => f.week },
  { id: "states", name: "מצב האישור", needs: f => f.findings },
  { id: "leaps", name: "דילוגי הצפנים", needs: f => f.ciphers },
]);
export const formsFor = (facts, allowed = GAUGE_FORMS.map(g => g.id)) => [...new Set(allowed)].map(id => GAUGE_FORMS.find(g => g.id === id)).filter(g => g && Boolean(g.needs(facts)));

/** The canonical seat of every gauge: what stands at the top of a screen, and what opens behind it. `reads` answer the top line; `more` is read only when it is opened.
 *  The site as a whole speaks first about its searches. The rhythm of the community leads only in the community. */
export const GAUGE_SCREENS = Object.freeze({
  calculator: { top: "awake", deep: ["trends", "figure", "trend", "searches"], activity: "computes", reads: ["reality", "wall", "pulse", "trends"], more: ["today"] },
  number: { top: "ring", deep: ["stages", "states", "trend", "trends"], reads: ["reality", "findings", "list", "trends"], scope: "number" },
  els: { top: "awake", deep: ["figure", "trends", "searches"], activity: "els_searches", reads: ["reality", "wall", "pulse", "trends"], more: ["today"] },
  home: { top: "awake", stage: ["awake"], deep: ["trends", "searches", "people", "total", "trend", "word", "stages"], activity: "computes", reads: ["reality", "wall", "pulse", "trends", "words"], more: ["today", "findings"], scope: "all" },
  now: { top: "awake", stage: ["searches", "people", "total"], deep: ["trends", "searches", "people", "total", "trend", "word"], activity: "computes", reads: ["reality", "wall", "pulse", "trends"], more: ["today", "words"] },
  world: { top: "stages", deep: ["awake", "states", "ring", "trends"], reads: ["reality", "findings", "trends"], scope: "all" },
  heichal: { top: "trends", deep: ["searches", "people"], reads: ["trends"], more: ["pulse", "today"] },
  community: { top: "clock", deep: ["week", "pulse"], reads: ["rhythm"] },
  researcher: { top: "stages", deep: ["states", "ring"], reads: ["findings"], scope: "researcher" },
  ciphers: { top: "leaps", deep: [], reads: ["ciphers"] },   // the board under the work of /code
  stats: { top: "awake", deep: ["searches", "people", "total", "trends", "stages", "states", "clock", "week", "pulse"], activity: "computes", reads: ["reality", "groups", "wall", "pulse", "trends"], later: ["findings", "rhythm"], more: ["today"], scope: "all" },
});

/** What a stage needs beyond the reads of its screen: read only when that scene is the one that was drawn by lot. */
export const SCENE_READS = Object.freeze({ ring: ["findings"] });
/** A new scene at every visit, never the one before it. `roll` is a number from 0 up to 1. */
export function sceneOrder(pool, last, roll) {
  const first = pool.filter(id => id !== last), at = Math.floor(roll * first.length) % (first.length || 1);
  return [...first.slice(at), ...first.slice(0, at), ...pool.filter(id => id === last)];
}
/** The changing window: a figure, two of what people research, a figure, two more. Without trends the latest published expressions stand there instead; the two are never mixed. */
export function sceneReel(scenes, words, trends = null) {
  const lead = trends ? [...trends.numbers.slice(0, 6), ...trends.phrases.slice(0, 4)].sort((a, b) => a.place - b.place) : [];
  const out = [], list = lead.length ? lead : words || [], kind = lead.length ? { id: "trends", key: "lead" } : { id: "word", key: "word" };
  for (let i = 0; i < Math.max(scenes.length, Math.min(3, Math.ceil(list.length / 2))); i++) {
    if (scenes[i]) out.push({ id: scenes[i] });
    for (const k of [2 * i, 2 * i + 1]) if (list[k]) out.push({ id: kind.id, [kind.key]: list[k] });
  }
  return out;
}

/** What the weekly line of the site already told and a drawing cannot: the numbers opened most recently (never a count) and the cipher searches of the week. */
export function pulseAside(pulse) {
  if (!pulseUsable(pulse)) return null;
  const numbers = recentNumbers2029(Array.isArray(pulse.numbers) ? pulse.numbers : []).map(x => x?.n).filter(n => Number.isSafeInteger(n) && n > 0).slice(0, 6), els = activityFacts(pulse, "els_searches");
  return numbers.length || els ? { numbers, els: searchFacts(pulse) ? null : els } : null;
}
export function gaugeFacts({ screen, pulse = null, findings = null, list = null, rhythm = null, today = null, words = null, trends = null, ciphers = null, reality = null, groups = null, wall = null, value = null, now = null }) {
  const spec = GAUGE_SCREENS[screen], days = dayFacts(rhythm);
  const latest = wordFacts(words), asked = trendFacts(trends);
  const awake = awakeFacts(reality);
  return { awake, ownAwake: screen === "number" ? awakeOf(awake, value) : null, groups: groupFacts(groups), wall: wallFacts(wall), ciphers, trends: asked, own: screen === "number" ? trendPlace(asked, value) : null, searches: searchFacts(pulse, today), people: peopleFacts(pulse), total: totalFacts(pulse), words: latest, word: latest?.[0] || null, activity: spec?.activity ? activityFacts(pulse, spec.activity) : null, added: addedFacts(pulse), findings: findingFacts(findings), days, week: weekFacts(days), clock: clockFacts(rhythm), months: monthFacts(list, now),
    aside: spec?.reads.includes("pulse") && spec.activity === "computes" ? pulseAside(pulse) : null };
}

const turnWords = x => (x.turn ? `, ${x.turn > 0 ? "בעלייה" : "בירידה"} מול השבוע שלפניו` : "");
const pct = (a, b) => Math.round(a / b * 100);
const dayText = d => `${Number(d.slice(8))}.${Number(d.slice(5, 7))}`;
/** One plain sentence per gauge: what a screen reader hears, and what stands under the drawing. */
export function gaugeSentence(form, f) {
  const x = f.findings, a = f.activity;
  if (form === "awake") return awakeSentence(f);
  if (form === "trends") {
    if (f.lead) return `${trendName(f.lead)}, בין המספרים והביטויים הנחקרים ביותר ב־14 הימים האחרונים${turnWords(f.lead)}`;
    if (f.own) return `${he(f.own.n)} בין המספרים הנחקרים ביותר ב־14 הימים האחרונים${turnWords(f.own)}`;
    const top = f.trends.numbers.length ? f.trends.numbers : f.trends.phrases, first = top.filter(x => x.place === top[0].place);
    return `${first.length > 1 ? "הנחקרים ביותר" : "הנחקר ביותר"} ב־14 הימים האחרונים: ${first.slice(0, 3).map(trendName).join(", ")}`;
  }
  if (form === "searches") return `${he(f.searches.total)} חיפושים ב־7 הימים האחרונים: ${he(f.searches.calc.value)} במחשבונים ו־${he(f.searches.els.value)} בצופן`;
  if (form === "word") return `${f.word.phrase} = ${he(f.word.value)} בגימטריה רגילה`;
  if (form === "people") return `${he(f.people.value)} חקרו במחשבונים ובצופן ב־7 הימים האחרונים${f.people.hour ? `, מהם ${he(f.people.hour)} בשעה האחרונה` : ""}`;
  if (form === "total") return `${he(f.total.value)} חישובי גימטריה מאז ${monthLabel(f.total.since)}`;
  if (form === "ring") return `${he(x.approved)} מתוך ${he(x.total)} ממצאים אושרו מחקרית`;
  if (form === "stages") { const [all, calc, research, tree, promo] = x.stages.map(s => he(s.count)); return `נקלטו ${all} ממצאים. החישוב אומת ב־${calc}, אושרו מחקרית ${research}, שולבו בעץ ${tree} ופורסמו ${promo}`; }
  if (form === "states") return x.states.filter(s => s.count).map(s => `${he(s.count)} ${s.label}`).join(", ");
  if (form === "figure") return `${he(a.value)} ${a.label} ב־7 הימים האחרונים`;
  if (form === "pulse") { const t = f.days.at(-1), sum = f.days.slice(-7).reduce((s, d) => s + d.n, 0); return f.until ? `${he(sum)} הודעות ${f.who} ב־7 ימים, עד ${dayText(f.until)}` : `${he(sum)} הודעות בקהילה ב־7 הימים האחרונים, מהן ${he(t.n)} היום`; }
  if (form === "week") { const max = Math.max(...f.week.map(d => d.n)), top = f.week.filter(d => d.n === max).map(d => (d.today ? "היום" : `יום ${DAY_NAMES[d.day]}`)); return `${he(f.week.reduce((s, d) => s + d.n, 0))} הודעות ${f.who || "בקהילה"} השבוע. ${top.length > 1 ? "הימים הפעילים ביותר" : "היום הפעיל ביותר"}: ${top.join(" ו")}`; }
  if (form === "clock") return `השעה הפעילה ביותר ${f.who || "בקהילה"}: ${f.clock.peak}:00`;
  if (f.months) { const top = [...f.months].sort((p, q) => q.n - p.n)[0]; return `${he(top.n)} ממצאים נרשמו ב${monthLabel(top.m)}, החודש העמוס ביותר`; }
  const h = a.halves; return `${he(h.recent)} ${a.label} בחצי השבוע האחרון, מול ${he(h.earlier)} בחצי השבוע שלפניו`;
}
/** What is counted, in the reader's words. It stands in the open panel, beside the drawing it explains. */
export function gaugeNote(form, f) {
  if (form === "awake") return NOTES.reality;
  if (form === "trends") return `מוצג רק מה שחקרו לפחות ${TREND_FLOOR} מבקרים שונים. הגובה הוא המקום ברשימה, לא כמות. בלי שמות, ובלי מי שבחר במחקר פרטי.${f.trends.phrases.length ? "" : " עוד אין ביטוי שעבר את הסף."}`;
  if (form === "searches") return "כל חישוב במחשבונים וכל חיפוש בצופן נספרים פעם אחת. נספרות פעולות, לא אנשים.";
  if (form === "word") return "כל קרן היא אות, וגובהה לפי ערכה. מוצגים ביטויים מאומתים שפורסמו באתר, מהחדש לישן.";
  if (form === "people") { const each = Math.ceil(f.people.value / PEOPLE_LIGHTS); return `כל אור הוא ${each > 1 ? `${he(each)} מבקרים` : "מבקר אחד"}. מי שנכנס משני מכשירים נספר פעמיים. רובוטים אינם נספרים.`; }
  if (form === "total") return `כל סיבוב של החוט הוא ${he(turnOf(f.total.value))} חישובים.`;
  if (form === "ring") return f.findings.states[1].count ? `הקשת המלאה היא ממצאים שאושרו. הקשת הדקה היא ${he(f.findings.states[1].count)} ממצאים שרק חלק מהראיות שלהם אושרו.` : `הקשת המלאה היא ממצאים שאושרו, ${pct(f.findings.approved, f.findings.total)}% מהם.`;
  if (form === "stages") return "כל עמוד נמדד לבדו מול כל מה שנקלט, ולכן אין לחבר ביניהם.";
  if (form === "states") return "כל ממצא נספר פעם אחת, במצב אחד.";
  if (form === "figure") return "נספרות פעולות, לא אנשים.";
  if (form === "pulse") return `כל פעימה היא יום אחד. ${he(f.days.length)} הימים האחרונים, עד ${f.until ? dayText(f.until) : "היום"}.`;
  if (form === "week") return `נר כבוי הוא יום בלי הודעות.${f.until ? "" : " היום הנוכחי נמדד עד עכשיו."}`;
  if (form === "clock") return `${he(f.clock.total)} הודעות, לפי שעון ישראל.`;
  return f.months ? "לפי התאריך שבו כל ממצא נרשם. החודש הנוכחי עוד לא הסתיים." : "שני חצאים של אותו שבוע, בני שלושה ימים וחצי כל אחד.";
}
