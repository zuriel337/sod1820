// The canonical reads of the gauges: the one public pulse, and the three readers of #1808 through their one client. Nothing here is a new reader or a new cache.
import { readResearchPulse, watchResearchPulse } from "../../lib/researchPulse2029.js";
import { fetchLatestGematriaWords2029 } from "../../lib/research/homeLiving2029Readers.js";
import { TREND_HOURS } from "./gaugeModels2029.js";
import { findingsListModel, findingsModel, readCommunityRhythm, readFindings, readFindingsList } from "../../lib/research/researchMetrics2029.js";

// The day before the first of the previous month: at least a full month of days, and one shared answer for a whole month (the reader keeps one per date).
export function rhythmAnchor(now = new Date()) {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 2, 0)).toISOString().slice(0, 10);
}
/** The day of the reading, in Israel: the reader gives whole days, and only this says whether its last one is today or yesterday. */
export const israelDay = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
// The latest published expressions, a public answer that is the same for everyone. The gauge and the stream of the living Home take one answer, for ten minutes; a failure is not kept.
let kept = null;
export function latestWords(read = fetchLatestGematriaWords2029, now = Date.now()) {
  if (!kept || now - kept.at > 600000) { const mine = { at: now, answer: read() }; kept = mine; mine.answer.catch(() => { if (kept === mine) kept = null; }); }
  return kept.answer;
}
// The published ciphers: the rows and the rules of the public library itself, with only the few fields a drawing needs. One read in ten minutes; a failure is not kept.
const CIPHER_FIELDS = "slug,title,search_term,scope,skip_distance,created_at,library_published_at,home_hidden,status,visibility";
const CIPHER_PAGE = 1000;
let ciphersKept = null;
export function publishedCiphers(read = null, now = Date.now()) {
  if (!ciphersKept || now - ciphersKept.at > 600000) {
    const mine = { at: now, answer: (async () => {
      const [{ publicLibraryQuery2029, readPublicLibraryRows2029 }, { cipherFacts }] = await Promise.all([import("../../lib/research/publicLibraryContinuity2029.js"), import("./cipherFacts2029.js")]);
      const spec = { ...publicLibraryQuery2029({ kind: "codes", sort: "date" }), select: CIPHER_FIELDS, limit: CIPHER_PAGE }, rows = [];
      // The server answers a thousand rows at most. A full page has another one after it, so the count is always of the whole library.
      for (let page = null; !page || page.length === CIPHER_PAGE;) { page = await (read || readPublicLibraryRows2029)({ ...spec, offset: rows.length }); rows.push(...page); }
      return cipherFacts(rows);
    })() };
    ciphersKept = mine; mine.answer.catch(() => { if (ciphersKept === mine) ciphersKept = null; });
  }
  return ciphersKept.answer;
}
const LIVE = Object.freeze({ pulse: 168, today: 24, trends: TREND_HOURS });
export const gaugeReaders2029 = Object.freeze({
  /** A gauge that stays on the screen follows the server: every newer answer of the pulse, while someone looks. The other readers answer once. */
  watch: (key, listener) => (LIVE[key] ? watchResearchPulse(LIVE[key], data => { if (data) listener(data); }) : null),
  pulse: () => readResearchPulse(168),
  today: () => readResearchPulse(24),
  trends: () => readResearchPulse(TREND_HOURS),
  /** The rooms of the palace: the week against the weeks before it. Both answers are shared with the page, and the comparison is loaded only for the board that draws it. */
  board: async () => {
    const [{ trendBoard }, week, month] = await Promise.all([import("../../lib/trendBoard337.js"), readResearchPulse(168), readResearchPulse(720)]), board = trendBoard(week, month);
    return board && { board, week };
  },
  words: () => latestWords(),
  ciphers: () => publishedCiphers(),
  findings: ({ scope, value }) => readFindings(scope, scope === "all" ? null : value).then(findingsModel),
  list: ({ value }) => readFindingsList(value, { limit: 40 }).then(findingsListModel),
  rhythm: () => readCommunityRhythm(rhythmAnchor()).then(r => (r ? { ...r, asOf: israelDay() } : r)),
});
