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
test("emails are admin-only now, with a separate public path and visible blockers", () => {
  const m = o => hubItem({ ...base, kind: "mail_message", sourceRef: "inbound_emails:1", visibility: "public", ...o });
  const draft = m({ state: "held", mailProjection: "source_email_v1" });
  assert.equal(draft.visibility, "admin", "a mail can never be public through the item itself");
  assert.deepEqual(hubVisible([draft], { member: true }), []);
  assert.deepEqual(hubVisible([draft], { admin: true }).length, 1);
  assert.deepEqual(mailPublicPath(draft), ["held", "not-publication-ready"]);
  assert.deepEqual(mailPublicPath(m({ mailProjection: "source_email_v1", publicationReady: true })), []);
  assert.deepEqual(mailPublicPath(m({})), ["no-projection", "not-publication-ready"]);
  assert.equal(streamCandidate(draft, []).reason, "mail-needs-review");
});
