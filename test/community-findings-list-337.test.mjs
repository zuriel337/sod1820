// Findings by number (337, 24.12.2026): the shared list reader, its preview and its proposal. Reads files only; no network, no database.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findingsFor, cards, FINDINGS_NUMBERS, PAGE_SIZE, researchLabel, sourceOfFinding } from "../src/lib/community/communityFindingsList2029.js";
import { fetchResearchFindingsListForEntity } from "../src/lib/research/entityHubProjection.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const SQL = read("supabase/proposed/research-findings-list-337-20261224/01-list-reader.sql");

test("the five numbers of the review are present, each with real frozen rows", () => {
  assert.deepEqual([...FINDINGS_NUMBERS].sort((a, b) => a - b), [14, 16, 45, 358, 1237]);
  for (const n of FINDINGS_NUMBERS) assert.ok(findingsFor(n).total >= 1, String(n));
});

test("mobile starts at 12 findings and the rest comes in steps", () => {
  const first = findingsFor(1237);
  assert.equal(PAGE_SIZE, 12);
  assert.equal(first.shown.length, 12);
  assert.equal(first.hasMore, true);
  const all = findingsFor(1237, { count: 24 });
  assert.equal(all.shown.length, all.total);
  assert.equal(all.hasMore, false);
});

test("one card per source message; the other wordings stay reachable and nothing is lost", () => {
  const v = findingsFor(358, { count: 40 });
  assert.ok(v.cards.length < v.shown.length);
  assert.equal(v.cards.reduce((n, c) => n + c.group.length, 0), v.shown.length);
});

test("a finding that is not yet approved is public material, not private: its own word", () => {
  assert.equal(researchLabel({ r: false }), "גילוי ציבורי, טרם אושר");
  assert.equal(researchLabel({ r: true }), "אושר במחקר");
  assert.ok(findingsFor(14).shown.some(f => !f.r), "a listed finding without research approval");
});

test("the tree is a mark, never a condition: most listed findings have no place in it", () => {
  const v = findingsFor(358, { count: 40 });
  assert.ok(v.shown.some(f => f.tr) && v.shown.some(f => !f.tr));
});

test("a site channel is named as the site's own publication, not as the community", () => {
  assert.equal(sourceOfFinding({ k: "c", ch: "or-geula" }).site, true);
  assert.equal(sourceOfFinding({ k: "c", ch: "torat-haremez" }).site, false);
});

test("the snapshot holds no private channel, no message id beyond eight characters, and no link to a message", () => {
  const raw = read("src/lib/community/communityFindingsListSnapshot2029.json");
  assert.ok(!/@g\.us|mailto:|https?:\/\/(?!linswmnnkjxvweumprav\.supabase\.co\/storage)/.test(raw));
  for (const rows of Object.values(JSON.parse(raw).numbers)) for (const f of rows) assert.ok(f.sid.length === 8);
});

test("the client reader: the list reader when it exists, the old rows reader when it does not, nothing for a non-number", async () => {
  const node = { type: "number", label: "358" };
  const ok = { rpc: async (name, args) => { assert.equal(name, "research_findings_list_v1"); assert.equal(args.p_limit, 12); return { data: { items: [{ key: "a" }], next: "x|y" }, error: null }; } };
  const r = await fetchResearchFindingsListForEntity(node, { client: ok });
  assert.equal(r.via, "list_v1"); assert.equal(r.next, "x|y");
  assert.deepEqual((await fetchResearchFindingsListForEntity({ type: "topic", label: "x" }, { client: ok })).items, []);
  const missing = { rpc: async () => ({ data: null, error: { code: "PGRST202" } }) };
  const after = await fetchResearchFindingsListForEntity(node, { client: missing, after: "x|y" });
  assert.equal(after.via, "rows"); assert.deepEqual(after.items, []);
});

test("the proposal: reads only, no write, anon may read, one rule with the totals, privacy by scope and source", () => {
  assert.match(SQL, /language plpgsql\s+stable\s+security definer/);
  assert.match(SQL, /grant execute on function public\.research_findings_list_v1\(integer, integer, text\) to anon, authenticated/);
  assert.match(SQL, /r\.privacy_scope = 'public' and r\.status in \('approved', 'canonical', 'candidate'\)/);
  assert.match(SQL, /<> 'person_only'/);
  assert.match(SQL, /cu\.status = 'live'/);
  assert.match(SQL, /fn_research_claim_uid/);
  assert.ok(!/promoted_node_id is not null/i.test(SQL), "no place in the tree is required");
  assert.ok(!/community_tree_hints\s+(set|where)|insert into public\.community_tree_hints/i.test(SQL));
  for (const w of ["limit v_limit + 1", "'next'", "'hinted'"]) assert.ok(SQL.includes(w), w);
});

test("the tour face: the chapter exists and no hex colour, brown or manager word is in the new component", () => {
  const comp = read("src/components/community2029/RoyalTourFindings2029.jsx");
  const css = read("src/components/community2029/communityRoyalTour2029.css").split("Findings by number (337")[1];
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i.test(css));
  assert.ok(!/supabase\/proposed|work_log|sod1820 research|SQL|v\.admin/.test(comp.replace("viewer.admin", "")));
  assert.match(read("src/lib/community/communityRoyalTour2029.js"), /id: "findings"/);
});
