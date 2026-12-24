// The canonical reads of the gauges: the one public pulse, and the three readers of #1808 through their one client. Nothing here is a new reader or a new cache.
import { readResearchPulse } from "../../lib/researchPulse2029.js";
import { findingsListModel, findingsModel, readCommunityRhythm, readFindings, readFindingsList } from "../../lib/research/researchMetrics2029.js";

// The day before the first of the previous month: at least a full month of days, and one shared answer for a whole month (the reader keeps one per date).
export function rhythmAnchor(now = new Date()) {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit" }).format(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 2, 0)).toISOString().slice(0, 10);
}
export const gaugeReaders2029 = Object.freeze({
  pulse: () => readResearchPulse(168),
  findings: ({ scope, value }) => readFindings(scope, scope === "all" ? null : value).then(findingsModel),
  list: ({ value }) => readFindingsList(value, { limit: 40 }).then(findingsListModel),
  rhythm: () => readCommunityRhythm(rhythmAnchor()),
});
