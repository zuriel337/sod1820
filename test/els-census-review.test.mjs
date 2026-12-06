import assert from "node:assert/strict";
import test from "node:test";
import {
  attachCipherAudit, censusState, cipherCensusEvidence, filterCipherCensus, loadCipherCensus,
  projectCensusDecisions, validateCensusDecisions,
} from "../src/lib/elsCensusReview.js";

const privateDraft = {
  id: "a", title: "דוגמה פרטית", visibility: "private", status: "draft", self_published: true,
  owner_user_id: "owner", created_at: "2026-11-29T10:00:00Z", positions: { quality: { score: 21 } },
};
const publicLibrary = {
  id: "b", title: "דוגמה לצפנים", visibility: "public", status: "published", self_published: false,
  created_at: "2026-11-28T10:00:00Z", positions: { quality: { score: 39 } },
};

test("privacy takes priority over a stale self-publication flag", () => {
  assert.equal(censusState(privateDraft), "draft");
  assert.equal(censusState(publicLibrary), "library");
  assert.equal(censusState({ status: "hidden", visibility: "public", self_published: true }), "page");
  assert.equal(censusState({ status: "hidden", visibility: "private", self_published: false }), "hidden");
});

test("search, publication filters and sort preserve real zero and missing scores", () => {
  const rows = [privateDraft, publicLibrary, { ...publicLibrary, id: "c", positions: null }];
  assert.deepEqual(filterCipherCensus(rows, { sort: "quality", query: "דוגמה" }).map(row => row.id), ["b", "a", "c"]);
  assert.deepEqual(filterCipherCensus(rows, { state: "draft" }).map(row => row.id), ["a"]);
});

test("choices survive import and a changed publication or owner invalidates the old choice", () => {
  const rows = [privateDraft, publicLibrary];
  const decisions = projectCensusDecisions(rows, { a: "review", b: "hidden" });
  const payload = JSON.parse(JSON.stringify({ version: 1, decisions }));
  assert.deepEqual(validateCensusDecisions(payload, rows), { a: "review", b: "hidden" });
  assert.equal(payload.decisions[1].required_review, "admin_public_withholding");
  assert.equal(projectCensusDecisions(rows, { a: "library" })[0].required_review, "owner_publication_then_admin");
  assert.throws(() => validateCensusDecisions(payload, [{ ...privateDraft, owner_user_id: "other" }, publicLibrary]), /בעלות/);
  assert.throws(() => validateCensusDecisions(payload, [privateDraft, { ...publicLibrary, status: "hidden" }]), /מעמד/);
  assert.throws(() => validateCensusDecisions({ version: 1, decisions: [decisions[0], decisions[0]] }, rows), /כפולה/);
});

test("attached math evidence is invalidated by changed coordinates", () => {
  const saved = { ...publicLibrary, start_index: 1121 };
  const result = { anchor: { state: "recorded" } };
  const freshBundle = { version: 1, measured_at: "2026-11-30", entries: [{ id: "b", evidence: cipherCensusEvidence(saved), audit: result }] };
  assert.equal(attachCipherAudit([saved], freshBundle)[0].audit, result);
  assert.equal(attachCipherAudit([{ ...saved, start_index: 1 }], freshBundle)[0].audit, undefined);
});

function mockClient(pages, users) {
  const cursors = [];
  const columns = [];
  return {
    cursors, columns,
    auth: { getSession: async () => ({ data: { session: { user: { id: users.shift() } } } }) },
    from(table) {
      assert.equal(table, "els_records");
      return {
        select(value) { columns.push(value); return this; },
        order(key) { assert.equal(key, "id"); return this; },
        limit(size) { assert.equal(size, 100); return this; },
        gt(key, value) { assert.equal(key, "id"); cursors.push(value); return this; },
        abortSignal(signal) { assert.ok(signal); return { data: pages.shift() }; },
      };
    },
  };
}

test("keyset pagination goes beyond 100, and aborts before reading under a different principal", async () => {
  const page = Array.from({ length: 100 }, (_, id) => ({ id }));
  const client = mockClient([page, [{ id: 100 }]], ["admin", "admin"]);
  const signal = new AbortController().signal;
  assert.equal((await loadCipherCensus(client, "admin", signal)).length, 101);
  assert.deepEqual(client.cursors, [99]);
  assert.ok(client.columns.every(select => !select.includes("visitor_id")));
  const changed = mockClient([page, [{ id: 100 }]], ["admin", "other"]);
  await assert.rejects(loadCipherCensus(changed, "admin", signal), /חשבון המנהל השתנה/);
  assert.equal(changed.columns.length, 1);
});
