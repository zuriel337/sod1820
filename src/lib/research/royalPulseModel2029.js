// Royal Pulse — the pure model (MagicPath "Royal Pulse", component 481360121063161856 / revision 481363649978572800, ZURIEL 9.12.2026).
// The design file is a REFERENCE: its figures (metrics, 7-day series, feed, the 134,856 community base) were demo values. Nothing of them is here.
// Every number below comes from the ONE public activity reader (research_pulse_2029 → researchPulse2029.js), in its own windows and privacy floors:
//   · metrics    ← totals.human (computes / els_searches) and sections[].views — events, never people (TI v10)
//   · searches   ← phrases[]  (server-eligible public searches only: public_trend_approved + gematria_public_word_eligible)
//   · numbers    ← numbers[]  (opened most recently, hour-level last_at, per-number privacy floor)
//   · content    ← content[]  (non-draft public posts that are read now)
// The public sees how strong an item is (a level), never how many times it was opened (ZURIEL 29.11.2026); totals are aggregate and stay.
// No series is invented: the reader has no daily history, so the only comparison drawn is the server's own recent-vs-earlier halves (d.trend).
// No measurement is written here (siteActivity2029 / useSiteActivityView2029 stay the only writers); this module has no side effects.
import { pulseLevels2029, recentNumbers2029 } from "../researchPulse2029.js";

const list = value => Array.isArray(value) ? value : [];
const positive = value => Number.isSafeInteger(value) && value > 0 ? value : null;
const hasText = value => typeof value === "string" && value.trim().length > 0;

// The seven sections of the design that the canonical classifier (fn_ti_surface2029) can measure today. "בית המדרש" has no section key in
// the classifier (its pages fall into "other"), so it is left out rather than shown with an invented figure: it joins when the reader measures it.
// pick: where the value lives in the pulse payload; href: an existing public route (a section without a verified index route links to /stats).
export const ROYAL_PULSE_SECTIONS_2029 = Object.freeze([
  { id: "calculator", name: "מחשבון", metric: "חישובים בוצעו", unit: "חישובים", glyph: "∑", href: "/gematria", total: "computes", trend: "compute" },
  { id: "number", name: "דפי מספר", metric: "צפיות בדפי מספר", unit: "צפיות", glyph: "◇", href: "/stats", section: "number" },
  { id: "posts", name: "פוסטים", metric: "צפיות בפוסטים", unit: "צפיות", glyph: "✧", href: "/stats", section: "posts" },
  { id: "community", name: "קהילה", metric: "צפיות בקהילה", unit: "צפיות", glyph: "◎", href: "/community", section: "community" },
  { id: "els", name: "צפנים", metric: "חיפושי צופן", unit: "חיפושים", glyph: "▦", href: "/codes", total: "els_searches" },
  { id: "world", name: "עולם המחקר", metric: "צפיות במדור", unit: "צפיות", glyph: "✳", href: "/world", section: "world" },
]);

// Display names and routes for the "activity in sections" feed (only public sections; "other"/"personal"/"raziel" are never surfaced).
const FEED_SECTIONS = Object.freeze({
  home: ["דף הבית", "/"], calculator: ["מחשבון", "/gematria"], calculator_advanced: ["מחשבון מתקדם", "/calculator"], calculator_community: ["מחשבון הקהילה", "/community/calculator"],
  number: ["דפי מספר", "/stats"], posts: ["פוסטים", "/stats"], community: ["קהילה", "/community"], els: ["צופן", "/stats"], cipher: ["צפנים", "/codes"],
  world: ["עולם המחקר", "/world"], videos: ["סרטונים", "/stats"], books: ["ספרים", "/stats"], heichal: ["היכל", "/stats"],
});

// The trend the server already computed (recent half vs earlier half of the window, each above the privacy floor): a % only when earlier > 0.
export function royalPulseDelta2029(data, eventType) {
  const item = list(data?.trend).find(x => x?.event_type === eventType);
  if (!item || !positive(item.earlier) || !Number.isFinite(item.recent)) return null;
  return { recent: item.recent, earlier: item.earlier, percent: Math.round((item.recent - item.earlier) / item.earlier * 100) };
}

// Metrics: only sections whose value the reader really returned (above its floor). A missing value is a missing metric, never a zero and never "—".
export function royalPulseMetrics2029(data) {
  if (!data || data.version !== 1) return [];
  const views = new Map(list(data.sections).map(x => [x?.section, positive(x?.views)]));
  const human = data.totals?.human || {};
  const out = [];
  for (const def of ROYAL_PULSE_SECTIONS_2029) {
    const value = def.total ? positive(human[def.total]) : views.get(def.section) ?? null;
    if (!value) continue;
    out.push({ id: def.id, name: def.name, metric: def.metric, unit: def.unit, glyph: def.glyph, href: def.href, value, delta: def.trend ? royalPulseDelta2029(data, def.trend) : null });
  }
  return out;
}

// Hour-granular recency (the reader publishes last_at at hour precision only): never a minute, never a clock.
export function royalPulseRecency2029(lastAt, now = Date.now()) {
  const at = Date.parse(lastAt || "");
  if (!Number.isFinite(at)) return null;
  const hours = (now - at) / 3600000;
  if (hours < 0) return null;
  if (hours <= 2) return "בשעה האחרונה";
  if (hours <= 24) return "היום";
  if (hours <= 168) return "בשבוע האחרון";
  return "בחודש האחרון";
}

const levelOf = (levels, item) => levels.get(item)?.[1] || null;

// The rotating feed: eligible public searches, recently opened numbers, content read now and section activity, interleaved so the
// rotation never shows one kind for long. `windowData` is the adaptive window (searches, content, sections), `numbersData` the 30-day list.
export function royalPulseFeed2029(windowData, numbersData, now = Date.now(), limit = 12) {
  const usable = d => d && d.version === 1;
  const searches = [], numbers = [], content = [], sections = [];

  const phraseRows = usable(windowData) ? list(windowData.phrases).filter(x => hasText(x?.phrase)) : [];
  const phraseLevels = pulseLevels2029(phraseRows, x => x.events || 0);
  for (const x of phraseRows.slice(0, 6)) searches.push({ id: "s:" + x.phrase, kind: "search", label: x.phrase, href: "/gematria?q=" + encodeURIComponent(x.phrase), level: levelOf(phraseLevels, x) });

  const numberRows = usable(numbersData) ? recentNumbers2029(list(numbersData.numbers).filter(x => x && typeof x === "object" && Number.isSafeInteger(x.n) && x.n > 0)).slice(0, 8) : [];
  const numberLevels = pulseLevels2029(numberRows);
  for (const x of numberRows) numbers.push({ id: "n:" + x.n, kind: "number", label: x.n.toLocaleString("he-IL"), href: "/number/" + x.n, recency: royalPulseRecency2029(x.last_at, now), level: levelOf(numberLevels, x) });

  const contentRows = usable(windowData) ? list(windowData.content).filter(x => hasText(x?.title) && typeof x?.href === "string" && x.href.startsWith("/post/")).slice(0, 4) : [];
  const contentLevels = pulseLevels2029(contentRows);
  for (const x of contentRows) content.push({ id: "c:" + x.href, kind: "content", label: x.title, href: x.href, level: levelOf(contentLevels, x) });

  const sectionRows = usable(windowData) ? list(windowData.sections).filter(x => FEED_SECTIONS[x?.section] && positive(x?.views)).slice(0, 5) : [];
  const sectionLevels = pulseLevels2029(sectionRows, x => x.views);
  for (const x of sectionRows) sections.push({ id: "m:" + x.section, kind: "section", label: FEED_SECTIONS[x.section][0], href: FEED_SECTIONS[x.section][1], level: levelOf(sectionLevels, x) });

  // Interleave searches → numbers → content → sections, round after round.
  const lanes = [searches, numbers, content, sections], out = [];
  for (let i = 0; out.length < limit && lanes.some(l => i < l.length); i += 1) for (const lane of lanes) if (i < lane.length && out.length < limit) out.push(lane[i]);
  return out;
}

export const ROYAL_PULSE_FEED_TITLES_2029 = Object.freeze({ search: "חיפושים אחרונים", number: "דפי מספר שנפתחו", content: "נקרא עכשיו", section: "פעילות במדורים" });
export const ROYAL_PULSE_FILTERS_2029 = Object.freeze([["all", "הכל"], ["search", "חיפושים"], ["number", "דפי מספר"], ["content", "פוסטים"], ["section", "מדורים"]]);

// One call for the component: the metrics and the feed from the two windows the canonical reader already caches.
export function buildRoyalPulse2029(adaptive, numbers, now = Date.now()) {
  const data = adaptive?.data || null;
  return {
    period: adaptive?.label || null,
    metrics: royalPulseMetrics2029(data),
    feed: royalPulseFeed2029(data, numbers?.data || data, now),
    updatedAt: data?.computed_at || null,
    stale: data?.state === "stale",
  };
}
