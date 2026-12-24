// Findings by number (337, 24.12.2026): the shared list reader, its preview and its proposal. Reads files only; no network, no database.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findingsFor, cards, cardLabel, evidenceLabel, FINDINGS_NUMBERS, PAGE_SIZE, researchLabel, sourceOfFinding } from "../src/lib/community/communityFindingsList2029.js";
import { fetchResearchFindingsListForEntity } from "../src/lib/research/entityHubProjection.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const SQL = read("supabase/proposed/research-findings-list-337-20261224/01-list-reader.sql");

test("the five numbers of the review are present, each with real frozen rows", () => {
  assert.deepEqual([...FINDINGS_NUMBERS].sort((a, b) => a - b), [14, 16, 45, 358, 1237]);
  for (const n of FINDINGS_NUMBERS) assert.ok(findingsFor(n).total >= 1, String(n));
});

test("mobile starts at 12 findings and the rest comes in steps", () => {
  assert.equal(PAGE_SIZE, 12);
  const small = findingsFor(1237, { count: 5 });
  assert.equal(small.cards.length, 5);
  assert.equal(small.hasMore, true);
  const all = findingsFor(1237, { count: 24 });
  assert.equal(all.cards.length, all.total);
  assert.equal(all.hasMore, false);
});

test("one card = one canonical claim identity (claim_uid) at one number; each evidence keeps its own approval", async () => {
  const { claimUid, findingKey } = await import("../src/lib/community/communityFindingIdentity2029.js");
  assert.equal(claimUid('"שבנו"  =  358'), claimUid("שבנו = 358"));     // spacing and quotes only: the twin of fn_research_claim_uid
  assert.notEqual(claimUid("שבנו = 358"), claimUid("משיח = 358"));      // a different statement is a different finding
  assert.equal(findingKey({ t: "x", m: "מספר הכרחי" }), findingKey({ t: "x", m: "מילוי" }));   // the key is the canonical claim_uid alone (20A); the method is shown per evidence
  for (const n of [1237, 358, 14, 45, 16]) {
    const v = findingsFor(n, { count: 40 });
    assert.equal(v.cards.reduce((a, c) => a + c.group.length, 0), v.cards.reduce((a, c) => a + c.evidences.length, 0));
    for (const c of v.cards) {
      assert.equal(c.approvedCount, c.evidences.filter(e => e.approved).length);
      assert.equal(c.state, c.decidableCount === 0 ? "none" : c.approvedCount === 0 ? "pending" : c.approvedCount === c.decidableCount ? "approved" : "partial");
    }
  }
  assert.equal(cardLabel({ state: "partial" }), "אושר חלקית");
  assert.deepEqual(["approved", "partial", "pending", "none"].map(x => cardLabel({ state: x })), ["אושר", "אושר חלקית", "ממתין", ""]);   // the face stays clean: nothing at all for "no decision recorded"
  assert.equal(evidenceLabel({ status: "none" }), "ללא החלטה רשומה");
  assert.equal(findingsFor(1237, { count: 40 }).total, 12);
  assert.equal(findingsFor(358, { count: 40 }).total, 13);
});

test("a finding that is not yet approved is public material, not private: its own word", () => {
  assert.equal(researchLabel({ r: false }), "גילוי ציבורי, טרם אושר");
  assert.equal(researchLabel({ r: true }), "אושר במחקר");
  assert.ok(findingsFor(14).cards.some(c => !c.approved), "a listed finding without research approval");
});

test("the tree is a mark, never a condition: most listed findings have no place in it", () => {
  const v = findingsFor(358, { count: 40 });
  assert.ok(v.cards.some(c => c.tree) && v.cards.some(c => !c.tree));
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
  // one eligibility rule: the list reads package 20A's function and copies none of its conditions
  assert.match(SQL, /from public\.fn_research_open_findings_v1\(\) r/);
  assert.ok(!/privacy_scope = 'public' and r\.status in/.test(SQL) && !/cu\.status = 'live'/.test(SQL), "no copied eligibility condition");
  assert.match(SQL, /'research_n'.*'records_n'/);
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

test("tour3: three looks, a visible default-on site switch, relative time, a clean visitor face and a manager-only desk", async () => {
  const fs = await import("node:fs");
  const read = f => fs.readFileSync(new URL("../src/components/community2029/" + f, import.meta.url), "utf8");
  const shell = read("CommunityRoyalTour3.jsx");
  assert.match(shell, /showSitePublications\(params\)/, "site publications are on unless switched off (the shared rule)");
  assert.match(shell, /role="switch"/);
  assert.match(shell, /LOOKS\.map/);
  assert.match(shell, /manager \? <Desk/);
  const model = await import("../src/lib/community/communityRoyalTour3.js");
  assert.deepEqual(model.LOOKS.map(l => l.id), ["hall", "dome", "scroll"]);
  const now = Date.parse("2026-12-24T12:00:00Z");
  const ago = m => model.relTime(new Date(now - m * 60000).toISOString(), now);
  assert.equal(ago(5), "לפני 5 דקות"); assert.equal(ago(120), "לפני שעתיים"); assert.equal(ago(3 * 1440), "לפני 3 ימים");
  assert.equal(ago(31 * 1440), "לפני חודש"); assert.equal(ago(400 * 1440), "לפני שנה");
  assert.equal(model.differs("2026-12-24T10:00:00Z", "2026-11-01"), true);
  assert.equal(model.differs("2026-12-24T10:00:00Z", "2026-12-24"), false);
  // a researcher is shown as verified only by the trusted flag
  assert.equal(model.factsOf("shachar-kandro").verified, false);
  assert.equal(model.factsOf("tzvi-opoc").verified, true);
  // the closed groups' samples are reachable only from the desk and are loaded on demand, never imported by the visitor shell
  assert.ok(!/communityGroupSamplesAdmin/.test(shell));
  assert.match(read("RoyalT3Desk2029.jsx"), /import\("..\/..\/lib\/community\/communityGroupSamplesAdmin2029\.json"/);
  const samples = JSON.parse(fs.readFileSync(new URL("../src/lib/community/communityGroupSamplesAdmin2029.json", import.meta.url), "utf8"));
  assert.ok(!/https?:|@[a-z]|\d{3}[-\s]?\d{7}/i.test(JSON.stringify(samples)), "samples hold no link, email or phone");
  // no hex, no brown in the new layer
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(fs.readFileSync(new URL("../src/components/community2029/communityRoyalTour3.css", import.meta.url), "utf8")));
});
