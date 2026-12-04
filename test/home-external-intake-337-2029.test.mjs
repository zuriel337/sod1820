import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { externalIntakeModels2029, HOME_EXTERNAL_LIMIT } from "../src/lib/homeExternalIntake2029.js";

// ZURIEL 2.12.2026: what enters the site from outside, one item per public source, with no duplicate of anything the Home already shows.
const mk = (n, channel, at) => ({ id: `channel:${n}`, kind: "source", sourceKind: "channel_update", channel, sourceLabel: channel, label: `פריט ${n}`, at, arrivalAt: at, recordedAt: at,
  sourceRef: `channel_updates:${n}`, publicState: "published_channel_update", href: `/x${n}` });
const feed = { seen: {}, items: [mk(1, "or-geula", "2026-12-02T01:00:00Z"), mk(2, "reality-code", "2026-12-02T00:00:00Z"), mk(3, "reality-code", "2026-12-01T00:00:00Z"),
  mk(4, "site-news", "2026-12-02T02:00:00Z"), mk(5, "gilui-yomi", "2026-11-30T00:00:00Z")] };

test("one row per source, newest first; the site's own news and Or HaGeula (its own story rail) are not repeated", () => {
  const ids = externalIntakeModels2029(feed).map(model => model.id);
  assert.deepEqual(ids, ["channel:2", "channel:5"]);
  assert.ok(!ids.includes("channel:1"), "Or HaGeula has its own rail");
  assert.ok(!ids.includes("channel:4"), "site news is a site update, not an outside source");
  assert.ok(!ids.includes("channel:3"), "the older item of the same source");
});

test("anything already shown in the updates list is left out, by id or by the occurrence it stands for", () => {
  assert.deepEqual(externalIntakeModels2029(feed, { exclude: [{ id: "channel:5" }] }).map(model => model.id), ["channel:2"]);
  assert.deepEqual(externalIntakeModels2029(feed, { exclude: [{ id: "other", item: { sourceRef: "channel_updates:2" } }] }).map(model => model.id), ["channel:5"]);
  assert.deepEqual(externalIntakeModels2029(null), []);
  assert.deepEqual(externalIntakeModels2029({ items: [] }), []);
  assert.ok(HOME_EXTERNAL_LIMIT <= 6);
});

test("Home wiring: Or HaGeula on its own gate, the outside rail after it, the big windows kept under one closed details", () => {
  const home = readFileSync(new URL("../src/components/experience2029/HomeComposition2029.jsx", import.meta.url), "utf8");
  assert.match(home, /publicReadingPath\("\/or-geula"/);
  assert.match(home, /\{orGeulaOpen( && !living)? \? <Section title="אור הגאולה"/);   // the default layout keeps its own gate; the living layout renders the section itself
  assert.doesNotMatch(home, /\{worldOpen \? <Section title="אור הגאולה"/);
  const at = text => home.indexOf(text);
  assert.ok(at('title="אור הגאולה"') < at("<HomeExternalIntake2029") && at("<HomeExternalIntake2029") < at('data-home-more="true"'));
  const more = home.slice(at('data-home-more="true"'), at('id="home-newsletter"'));
  for (const kept of ['title="שביעי באוקטובר"', "{entry}", "<HomeAvailabilityMap"]) assert.ok(more.includes(kept), `${kept} is kept inside "עוד באתר", not deleted`);
  assert.doesNotMatch(more.slice(0, 40) + "", /open/, "closed by default");
  assert.match(home, /const HomeExternalIntake2029 = lazy\(/, "loaded on approach (Speed Law)");
});
