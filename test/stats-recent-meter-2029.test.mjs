// /stats (ZURIEL 29.11.2026): the numbers opened most recently first, and a strength meter ("הכי הרבה" / "בינוני" / "פחות") instead of counts
// for the public; the exact count is shown to the administrator only. Within traffic_intelligence_law: the lists stay the ones above the
// privacy floor (research_pulse_2029), only their order and their presentation change.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pulseLevels2029, recentNumbers2029, PULSE_LEVELS_2029 } from "../src/lib/researchPulse2029.js";

test("the most recently opened number first; a tie by recency keeps the stronger first", () => {
  const list = recentNumbers2029([{ n: 345, events: 20, last_at: "2026-11-27T00:00:00Z" }, { n: 4307, events: 15, last_at: "2026-11-28T19:00:00Z" }, { n: 14, events: 12, last_at: "2026-11-28T19:00:00Z" }]);
  assert.deepEqual(list.map(x => x.n), [4307, 14, 345]);
});

test("three levels by place in the list, never a count; a short list is all at the top", () => {
  const items = [6, 5, 4, 3, 2, 1].map(events => ({ events }));
  const levels = pulseLevels2029(items);
  assert.deepEqual(items.map(x => levels.get(x)[0]), ["high", "high", "mid", "mid", "low", "low"]);
  assert.deepEqual(pulseLevels2029([{ events: 3 }, { events: 1 }]).size, 2);
  assert.ok([...pulseLevels2029([{ events: 3 }, { events: 1 }]).values()].every(level => level === PULSE_LEVELS_2029[0]));
});

test("the page shows the meter to everyone and the count to the administrator only", () => {
  const page = readFileSync(new URL("../src/pages/Stats2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /<h3>המספרים שנפתחו לאחרונה<\/h3>/);
  assert.doesNotMatch(page, /המספרים שנפתחים הכי הרבה/);
  assert.match(page, /const admin = isAdmin === true;/);
  assert.match(page, /\{admin && count != null \? <span className="stats29-admin-count">/);
  for (const unit of ["פתיחות", "חישובים", "קריאות", "בחירות"]) assert.doesNotMatch(page, new RegExp(`pulseCount\\(x\\.events\\)\\} ${unit}`), unit);
});

// ZURIEL 29.11.2026 (second request): recent numbers everywhere statistics appear, several of them, and one reading of all number pages.
import { createHash } from "node:crypto";
import { readRecentNumbersPulse, RECENT_NUMBERS_HOURS } from "../src/lib/researchPulse2029.js";
const src = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the recent-numbers reader is the 30-day window of the same public reader, named", async () => {
  assert.equal(RECENT_NUMBERS_HOURS, 720);
  const asked = [];
  const r = await readRecentNumbersPulse(h => { asked.push(h); return Promise.resolve({ version: 1, state: "measured", numbers: [] }); });
  assert.deepEqual(asked, [720]);
  assert.equal(r.label, "החודש האחרון");
  assert.equal(await readRecentNumbersPulse(() => Promise.resolve({ version: 1, state: "refreshing" })), null);
});

test("calculator, Now, section strips and the activity cards list recent numbers first, several, with no count to the public", () => {
  const calc = src("src/components/gematria2029/CalculatorPulseLine2029.jsx");
  assert.match(calc, /read = readRecentNumbersPulse/);
  assert.match(calc, /recentNumbers2029\(d\?\.numbers\)\.slice\(0, 6\)/);
  assert.match(calc, /נפתחו לאחרונה:/);
  const now = src("src/components/experience2029/NowPulseLine2029.jsx");
  assert.match(now, /recentNumbers2029\(Array\.isArray\(d\.numbers\)[^\n]*\.slice\(0, 6\)/);
  assert.doesNotMatch(now, /מספרים חמים/);
  const section = src("src/components/experience2029/SectionPulse2029.jsx");
  assert.match(section, /const READ = \{ number: \(\) => readRecentNumbersPulse\(\) \}/);
  assert.doesNotMatch(section, /\$\{pulseCount\(x\.events\)\} פתיחות/);
  const activity = src("src/components/experience2029/ActivityPulse2029.jsx");
  assert.match(activity, /recentNumbers2029\(d\.numbers\)\.slice\(0,4\)/);
  assert.doesNotMatch(activity, /פתיחות בטווח/);
});

test("no statistics surface speaks of an old site and a new site", () => {
  for (const file of ["src/components/experience2029/SectionPulse2029.jsx", "src/pages/Stats2029Page.jsx", "src/components/gematria2029/CalculatorPulseLine2029.jsx", "src/components/experience2029/NowPulseLine2029.jsx", "src/components/experience2029/ActivityPulse2029.jsx"]) {
    const ui = src(file).split("\n").filter(line => !/^\s*\/\//.test(line)).join("\n");
    assert.doesNotMatch(ui, /באתר הקודם|האתר הישן|האתר החדש|אתר ישן|אתר חדש/, file);
  }
  const page = src("src/pages/Stats2029Page.jsx");
  assert.match(page, /<Tile value=\{d\.history\.number_views_total\} label="פתיחות של דפי מספר"/);
  assert.match(page, /d\.history\.combined \? "הערכים שחושבו הכי הרבה מאז תחילת המדידה"/);
});

test("the server proposal joins both number-page measurements on the exact live preimage, and is a proposal only", () => {
  const dir = "supabase/proposed/stats-number-pages-combined-20261129/";
  const def = text => { const i = text.indexOf("CREATE OR REPLACE FUNCTION public.fn_ti_activity_pulse2029"); const j = text.indexOf("end $function$", i); return text.slice(i, j + "end $function$".length) + "\n"; };
  const before = def(src(dir + "fn_ti_activity_pulse2029.before.sql"));
  assert.equal(createHash("md5").update(before).digest("hex"), "83b931888f51de9429367006c6608e9d");
  const apply = src(dir + "apply.psql");
  assert.match(apply, /PROPOSAL ONLY/);
  assert.match(apply, /<> '83b931888f51de9429367006c6608e9d'/);
  const after = src(dir + "fn_ti_activity_pulse2029.after.sql");
  assert.match(after, /from public\.page_views where kind='number'/);
  assert.match(after, /-'number_history'\)/, "the cached block never leaves the server as is");
  assert.match(after, /having count\(\*\)>=30/);
  assert.match(src(dir + "rollback.psql"), /83b931888f51de9429367006c6608e9d/);
});
