import test from "node:test";
import assert from "node:assert/strict";
import { clearElsDraft, readElsDraft, writeElsDraft } from "../src/lib/research/elsLocalRecovery.js";

test("recovery respects tab, account, source record and expiry", () => {
  const records = new Map();
  const storage = () => ({ getItem: key => records.get(key), setItem: (key, value) => records.set(key, value), removeItem: key => records.delete(key) });
  const input = { query: "בדיקה" };
  assert.equal(writeElsDraft(storage, { owner: "owner-A", record: "record-A" }, null, input, {}, null, 0), true);
  assert.equal(readElsDraft(storage, "owner-A", "record-A", false, 100)?.input.query, input.query);
  assert.equal(readElsDraft(storage, "owner-B", "record-A", false, 100), null);
  assert.equal(readElsDraft(storage, null, "record-A", false, 100), null);
  assert.equal(readElsDraft(storage, "owner-A", "record-B", false, 100), null);
  assert.equal(readElsDraft(storage, "owner-A", "record-A", false, 86400001), null);
  assert.equal(records.size, 0);
  assert.equal(writeElsDraft(storage, { owner: null, record: null }, { verification: { state: "CANDIDATE" } }, input, {}, null), true);
  assert.equal(readElsDraft(storage, "owner-B", null)?.item, null);
  clearElsDraft(storage, "owner-B", null);
  assert.equal(records.size, 0);
});
