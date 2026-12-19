import test from "node:test";
import assert from "node:assert/strict";
import { mailPublicPath, hubItem, hubVisible, selectHub, streamCandidate, threadMails, discussionSubject, hereContext } from "../src/lib/community/communityHub2029.js";

const base = { kind: "channel_update", sourceRef: "channel_updates:x", title: "t", text: "body", credit: "c", source: "s", arrivalAt: "2026-12-18T00:00:00Z", visibility: "public" };
const mk = o => hubItem({ ...base, ...o });

test("an item needs a known kind and a source; private and held never surface", () => {
  assert.equal(hubItem({ ...base, kind: "unknown" }), null);
  assert.equal(hubItem({ ...base, sourceRef: "" }), null);
  assert.equal(hubItem({ ...base, state: "private" }), null);
  assert.equal(hubItem({ ...base, state: "held" }), null);
  assert.equal(hubItem({ ...base, kind: "group_message", state: "held", groupProof: true }), null, "a real hold hides even a proven group row");
  assert.equal(mk({ visibility: "weird" }).visibility, "admin", "unknown visibility is the most restrictive");
});
test("permissions only narrow: guests, members, admin", () => {
  const items = [mk({ sourceRef: "a", visibility: "public" }), mk({ sourceRef: "b", visibility: "members" }), mk({ sourceRef: "c", visibility: "admin" })];
  assert.deepEqual(hubVisible(items, {}).map(i => i.sourceRef), ["a"]);
  assert.deepEqual(hubVisible(items, { member: true }).map(i => i.sourceRef), ["a", "b"]);
  assert.deepEqual(hubVisible(items, { admin: true }).map(i => i.sourceRef), ["a", "b", "c"]);
});
test("selection filters by kind, query and removes duplicates", () => {
  const items = [mk({ sourceRef: "a", text: "alpha" }), mk({ sourceRef: "a", text: "alpha" }), mk({ kind: "mail_message", sourceRef: "m", text: "beta", visibility: "admin" })];
  assert.equal(selectHub(items, { viewer: { admin: true } }).length, 2);
  assert.equal(selectHub(items, { filter: "mail", viewer: { admin: true } }).length, 1);
  assert.equal(selectHub(items, { query: "alpha" }).length, 1);
});
test("mail threads group only by a proven parent, not by subject or sender", () => {
  const m = (ref, parentRef, title) => mk({ kind: "mail_message", sourceRef: ref, parentRef, title, visibility: "admin", arrivalAt: "2026-12-18T0" + ref.slice(-1) + ":00:00Z" });
  const threads = threadMails([m("m1", null, "same"), m("m2", "m1", "same"), m("m3", null, "same"), m("m4", "ghost", "same")]);
  assert.equal(threads.length, 3);
  assert.equal(threads.find(t => t.root === "m1").mails.length, 2);
});
test("manual stream add references the source, never re-uploads, never duplicates", () => {
  const ok = streamCandidate(mk({ sourceRef: "n" }), []);
  assert.equal(ok.ok, true); assert.equal(ok.entry.upload, false);
  assert.equal(streamCandidate(mk({ sourceRef: "n" }), [{ sourceRef: "n" }]).reason, "already-in-stream");
  assert.equal(streamCandidate(mk({ sourceRef: "r1", kind: "recording", mediaRef: "mm" }), [{ sourceRef: "other", mediaRef: "mm" }]).reason, "already-in-stream");
  assert.equal(streamCandidate(mk({ visibility: "members" }), []).reason, "not-public");
  assert.equal(streamCandidate(mk({ kind: "mail_message" }), []).reason, "mail-needs-review");
  assert.equal(streamCandidate(mk({ kind: "owner_material", credit: "" }), []).reason, "credit-missing");
});
test("discussion identity reuses the existing subject builders; unproven items get none", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  assert.deepEqual(discussionSubject(mk({ kind: "cipher", sourceRef: "els_records:" + id, subject: { id, slug: "s" } })), { type: "els", id, slug: "s" });
  assert.equal(discussionSubject(mk({ kind: "recording" })), null);
  assert.equal(discussionSubject(null), null);
});
test("here-context maps the surface to a scope without side effects", () => {
  assert.equal(hereContext("/post/abc").scope, "post");
  assert.equal(hereContext("/world", "?finding=x").subjectRef, "finding:x");
  assert.equal(hereContext("/community", "?group=g").filter, "groups");
  assert.equal(hereContext("/").scope, "site");
});

test("group source rows: status private is operational and shown when the server proof admits them", () => {
  const g = o => hubItem({ ...base, kind: "group_message", sourceRef: "channel_updates:g", ...o });
  assert.ok(g({ state: "private", groupProof: true }), "proven private research_first row is shown");
  assert.equal(g({ state: "private" }), null, "no server proof, no display");
  assert.equal(g({ state: "private", groupProof: "true" }), null, "proof must be literally true");
  assert.equal(g({ groupProof: true, worldFeedWriter: false }).worldFeed, false, "community shows writers outside the four world-feed writers");
  assert.equal(g({ groupProof: true, worldFeedWriter: true }).worldFeed, true);
});
test("approved-writer emails are public only through the server proof; exclusions and unproven mail stay admin-only", () => {
  const m = o => hubItem({ ...base, kind: "mail_message", sourceRef: "inbound_emails:1", visibility: "public", ...o });
  const unproven = m({ state: "held", mailProjection: "source_email_v1" });
  assert.equal(unproven.visibility, "admin", "a mail is never public through the client flag alone");
  assert.deepEqual(hubVisible([unproven], { member: true }), []);
  assert.equal(hubVisible([unproven], { admin: true }).length, 1);
  assert.deepEqual(mailPublicPath(unproven), ["not-approved-writer"]);
  assert.equal(m({ mailProof: "true" }).visibility, "admin", "proof must be literally true");
  const proven = m({ mailProof: true });
  assert.equal(proven.visibility, "public");
  assert.equal(hubVisible([proven], {}).length, 1, "visible to a public viewer in the same stream");
  assert.deepEqual(mailPublicPath(proven), []);
  assert.equal(m({ mailProof: true, state: "held" }).visibility, "public", "an old held no longer blocks a proven approved-writer mail");
  const excluded = m({ mailProof: true, mailExcluded: true });
  assert.equal(excluded.visibility, "admin", "explicit privacy exclusion always wins");
  assert.deepEqual(mailPublicPath(excluded), ["privacy-excluded"]);
  assert.equal(m({ mailProof: true, visibility: "admin" }).visibility, "admin", "the server decides the audience");
  assert.equal(streamCandidate(proven, []).reason, "mail-needs-review", "promotion to the reality stream stays a separate manual step");
});
test("proven mails thread with group-style proven parents and dedupe by source reference", () => {
  const m = (ref, parentRef) => hubItem({ ...base, kind: "mail_message", sourceRef: ref, parentRef, mailProof: true, visibility: "public", arrivalAt: "2026-12-18T0" + ref.slice(-1) + ":00:00Z" });
  const items = [m("e1", null), m("e2", "e1"), m("e2", "e1")];
  assert.equal(selectHub(items, { filter: "mail" }).length, 2);
  assert.equal(threadMails(items).find(t => t.root === "e1").mails.length, 2);
});

import { mailRowToHubRaw, fetchCommunityMailArrivals, COMMUNITY_MAIL_READER, HUB_CATEGORIES } from "../src/lib/community/communityHub2029.js";
import { readFileSync } from "node:fs";
const U1 = "11111111-1111-4111-8111-111111111111", U2 = "22222222-2222-4222-8222-222222222222";
const row = o => ({ id: U1, subject: "נושא", body: "טקסט מחקרי", created_at: "2026-12-18T10:00:00Z", contributor_slug: "zion-siboni", contributor_name: "ציון סיבוני", category: "gilui-yomi", proof_basis: "verified_webhook", parent_id: null, thread_root: U1, ...o });
test("mail rows: category gilui-yomi inside one stream, filter is internal, no copy", () => {
  const a = hubItem(mailRowToHubRaw(row())), b = hubItem(mailRowToHubRaw(row({ id: U2, parent_id: U1, thread_root: U1, category: null })));
  assert.equal(a.category, "gilui-yomi");
  assert.equal(a.source, "הגילוי היומי");
  assert.equal(b.category, null);
  assert.equal(b.parentRef, "inbound_emails:" + U1);
  const all = selectHub([a, b], { viewer: {} });
  assert.equal(all.length, 2, "'all' is one chronological stream");
  assert.deepEqual(selectHub([a, b], { viewer: {}, category: "gilui-yomi" }).map(i => i.sourceRef), ["inbound_emails:" + U1]);
  assert.ok(HUB_CATEGORIES.some(([k]) => k === "gilui-yomi"));
});
test("mail rows are re-redacted and dropped without writer slug or a recognised basis; unknown category stays uncategorised", () => {
  const r = mailRowToHubRaw(row({ body: "כתבו ל-a@b.co או 050-123-4567 https://x.example/p" }));
  assert.ok(!/a@b\.co|050-123|x\.example/.test(r.text), "address, number and link are scrubbed");
  assert.equal(mailRowToHubRaw(row({ contributor_slug: "" })), null);
  assert.equal(mailRowToHubRaw(row({ proof_basis: "from_header" })), null);
  assert.equal(mailRowToHubRaw(row({ category: "made-up" })).category, null);
  assert.equal(mailRowToHubRaw(row({ body: "   " })), null);
});
test("mail discussion subject: only a proven public mail, through the existing message records", () => {
  const a = hubItem(mailRowToHubRaw(row()));
  assert.deepEqual(discussionSubject(a), { type: "inbound_email", id: U1 });
  assert.equal(discussionSubject(hubItem({ ...base, kind: "mail_message", sourceRef: "inbound_emails:" + U1 })), null, "unproven mail opens no discussion");
});
test("reader: one RPC, original arguments, mapped through the second line", async () => {
  const calls = [];
  const rpc = async (name, args) => { calls.push([name, args]); return { data: [row(), row({ id: U2, contributor_slug: "" })], error: null }; };
  const items = await fetchCommunityMailArrivals({ limit: 99, rpc });
  assert.deepEqual(calls, [[COMMUNITY_MAIL_READER, { p_limit: 40, p_before: null }]]);
  assert.equal(items.length, 1);
  await assert.rejects(() => fetchCommunityMailArrivals({ rpc: async () => ({ data: null, error: new Error("x") }) }));
});
test("final SQL: explicit approval flag (not trusted alone), no public execute, scrubbed output, exclusion honoured", () => {
  const sql = readFileSync(new URL("../supabase/proposed/20261219000100_community_mail_arrivals_v1_PROPOSAL.sql", import.meta.url), "utf8");
  assert.match(sql, /mail_public_enabled'\s*,\s*'false'\)\s*=\s*'true'/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ""), /trusted/);
  assert.match(sql, /revoke all on function public\.community_mail_arrivals_v1\(integer, timestamptz\) from public/);
  assert.match(sql, /grant execute[^;]*to anon, authenticated, service_role/);
  assert.match(sql, /privacy_exclude/);
  assert.match(sql, /verified_webhook/);
  assert.match(sql, /\[דוא״ל\]/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ""), /from_email\s*(,|\bas\b)|e\.to_email|body_html|e\.meta\b[^;]*returns/);
  assert.match(sql, /update public\.contributors[\s\S]*where slug = 'zion-siboni'/);
  assert.equal((sql.match(/"mail_public_enabled":"true"/g) || []).length, 2, "exactly two approved email writers");
  assert.match(sql, /id = 'ff2e5ab1-7c20-4d58-9c65-3d29e008cde5'[\s\S]*user_id = '2702ccc0-705e-46c7-8455-a26c80fcaf72'/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ""), /openweb|r-b6ce542a|merged_into\s*=|delete\s+from|insert\s+into\s+public\.(contributors|users)|update\s+public\.users/i, "no merge, no account creation or deletion, system identity untouched");
  assert.match(sql, /\(fw\|fwd\)/, "forwarded mail is never published");
});
import { creditFor, SYSTEM_CREDIT, SYSTEM_SLUGS } from "../src/lib/community/communityHub2029.js";
test("identities: system shown as the system, owner's name never shown, quotes trimmed, system mailbox is not an author", () => {
  assert.equal(creditFor("r-b6ce542a2b0747498aba532c886f6de7", "sod1820"), SYSTEM_CREDIT);
  assert.equal(creditFor("openweb-u-3kub1womg6wz", "Yosi Viner"), SYSTEM_CREDIT);
  assert.equal(creditFor(null, "יוסי וינר"), SYSTEM_CREDIT, "the name never appears even without a slug");
  assert.equal(creditFor("mail-source-ff2e5ab17c204d589c653d29e008cde5", '"סוד החשמל הרב פיש"'), "סוד החשמל הרב פיש");
  assert.equal(creditFor("zion-siboni", "ציון סיבוני"), "ציון סיבוני");
  assert.equal(SYSTEM_SLUGS.length, 2);
  for (const slug of SYSTEM_SLUGS) assert.equal(mailRowToHubRaw(row({ contributor_slug: slug, contributor_name: "Yosi Viner" })), null, "content passing through the system mailbox is never attributed to the system");
  const g = hubItem({ ...base, kind: "group_message", groupProof: true, sourceRef: "channel_updates:1", creatorSlug: "r-b6ce542a2b0747498aba532c886f6de7", credit: "sod1820" });
  assert.equal(g.credit, SYSTEM_CREDIT);
  const rf = hubItem(mailRowToHubRaw(row({ contributor_slug: "mail-source-ff2e5ab17c204d589c653d29e008cde5", contributor_name: '"סוד החשמל הרב פיש"', category: null })));
  assert.equal(rf.credit, "סוד החשמל הרב פיש");
  assert.equal(rf.category, null, "other writers keep their existing source attribution; no forced category");
});
