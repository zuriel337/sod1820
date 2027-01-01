// Foundation 14, the four gaps found after #1906: a mark, a sentence, a retry and an identity that belong to ONE item in ONE list. The real runtime, a synthetic server.
import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { applyResearchOps, emptyResearchState, entityIdentity, makeResearchOp } from "../src/lib/research/researchSyncState.js";
import { createResearchSyncRuntime } from "../src/lib/research/researchSyncRuntime.js";
import { itemKey, itemReceipt, knownItem, useResearchAdd2029 } from "../src/lib/research/personalSaveIndicator.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const store = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => void m.set(k, String(v)), removeItem: k => void m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } }; };
const VERSE = { id: "verse:בראשית א א", type: "verse", ref: "בראשית א א", title: "בראשית א א" }, BOOK = { id: "book:1", type: "book", ref: "1", title: "ספר" };
const settle = () => act(async () => { for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 1)); });

async function account({ storage = store(), session = store(), server = { state: emptyResearchState(), revision: 0, fail: false, hold: [], held: false, batches: [] } } = {}) {
  const snap = () => ({ ...server.state, revision: server.revision });
  const runtime = createResearchSyncRuntime({ userId: "a", storage, session, delay: 0, heartbeatMs: 0, resumePendingOnStart: false, readCloud: async () => { if (server.reading) await server.reading; return snap(); },
    writeCloud: async (_, ops, { batchId, expectedRevision }) => {
      server.batches.push(ops);
      if (server.held) await new Promise(r => server.hold.push(r));
      if (server.fail) throw new Error("synthetic outage");
      assert.equal(expectedRevision, server.revision);
      server.state = applyResearchOps(server.state, ops); server.revision += 1;
      return { ok: true, batch_id: batchId, applied_revision: server.revision, snapshot: snap() };
    } });
  const put = bucket => entity => runtime.commit([makeResearchOp("item_upsert", { bucket, entity }), makeResearchOp("history_add", { entity: { ...entity, t: 1 } })]);
  const research = () => ({ ...runtime.getSnapshot(), addToResearch: put("cart"), saveItem: put("library"), retryResearchSync: () => runtime.retry(), exportPendingResearch: runtime.exportPending });
  runtime.start(); await settle();
  // A mounted window with its two buttons; closing it forgets every press.
  const open = entity => {
    let view; const Window = () => { React.useSyncExternalStore(runtime.subscribe, runtime.getSnapshot); const base = { research: research(), entity, owner: "a" };
      view = { add: useResearchAdd2029(base), keep: useResearchAdd2029({ ...base, bucket: "library" }) }; return null; };
    let root; act(() => { root = TestRenderer.create(React.createElement(Window)); });
    return { get add() { return view.add; }, get keep() { return view.keep; }, press: kind => act(async () => { view[kind].add(); }), close: () => act(() => root.unmount()) };
  };
  return { runtime, research, server, open, storage, session };
}

test("1 · an item the server refused carries no mark, also after its window was closed and opened, and after a reload", async () => {
  const a = await account(); a.server.fail = true;
  let w = a.open(VERSE); await w.press("add"); assert.equal(w.add.inResearch, false, "no mark while it waits"); await settle();
  assert.deepEqual([w.add.inResearch, w.add.phase], [false, "failed"]); w.close();
  w = a.open(VERSE); assert.deepEqual([w.add.inResearch, w.add.phase], [false, "failed"]); assert.match(w.add.notice, /השרת לא אישר/); w.close(); a.runtime.release(); a.runtime.stop();
  a.server.fail = false;
  const b = await account(a); w = b.open(VERSE);
  assert.deepEqual([w.add.inResearch, w.add.phase, w.add.notice], [false, "unsent", "עוד לא אושר בחשבון. לחצו שוב כדי לשלוח."]);
  await w.press("add"); await settle(); assert.deepEqual([w.add.inResearch, w.add.phase], [true, "confirmed"]); assert.equal(b.server.state.cart.length, 1);
  w.close(); w = b.open(VERSE); assert.deepEqual([w.add.inResearch, w.add.notice], [true, ""], "a return to a confirmed item is quiet");
});

test("2 · after a failure one press sends: the same batch from an open or a reopened window, and a new item beside it", async () => {
  const a = await account(); a.server.fail = true;
  let w = a.open(VERSE); await w.press("add"); await settle(); w.close(); w = a.open(VERSE);
  const waits = a.runtime.exportPending().queue; assert.equal(waits.length, 1);
  await w.press("add"); await settle(); assert.deepEqual(a.runtime.exportPending().queue, waits, "still down: the one batch, unchanged"); assert.equal(w.add.phase, "failed");
  a.server.fail = false; const other = a.open(BOOK); await other.press("add"); await settle();
  assert.deepEqual([w.add.phase, other.add.phase], ["confirmed", "confirmed"]); assert.equal(a.server.state.cart.length, 2);
  a.server.held = true; const third = a.open({ ...BOOK, id: "book:2", ref: "2" }); await third.press("add"); await settle(); const sent = a.server.batches.length;
  await third.press("add"); await third.press("add"); a.server.held = false; a.server.hold.splice(0).forEach(r => r()); await settle();
  assert.equal(a.server.batches.length, sent, "presses while it waits add nothing"); assert.equal(third.add.phase, "confirmed");
});

test("3 · the two buttons are told apart: each waits, fails and is confirmed for itself", async () => {
  const a = await account(); a.server.held = true;
  const w = a.open(VERSE); await w.press("keep"); await settle(); await w.press("add"); await settle();
  assert.deepEqual([w.keep.phase, w.add.phase, w.keep.inResearch, w.add.inResearch], ["saving", "saving", false, false]);
  a.server.hold.shift()(); await settle();
  assert.deepEqual([w.keep.phase, w.keep.confirmed, w.add.phase, w.add.inResearch], ["confirmed", true, "saving", false], "the save is confirmed while the research still waits");
  a.server.fail = true; a.server.hold.shift()(); await settle();
  assert.deepEqual([w.keep.confirmed, w.keep.notice, w.add.phase], [true, "", "failed"], "a refused add does not take the confirmed save back");
  assert.equal(itemReceipt(a.research(), "library", r => entityIdentity(r) === entityIdentity(VERSE)).confirmed, true);
  a.server.fail = a.server.held = false; await w.press("add"); await settle(); assert.deepEqual([w.add.phase, w.add.inResearch], ["confirmed", true]);
});

test("4 · one item by type and reference: the address of its row is the same item, and pressing again sends nothing", async () => {
  const row = { type: "verse", id: VERSE.id, label: VERSE.title };
  assert.equal(itemKey(row), itemKey(VERSE)); assert.notEqual(itemKey({ ...row, type: "phrase" }), itemKey(VERSE), "another type is another item");
  const page = { ...VERSE, link: "/bible/1", metadata: { text: "t" } };
  assert.deepEqual(knownItem(row, { history: [{ ...page, t: 5 }] }), page, "the row's own reference, words and page");
  assert.equal(knownItem({ type: "video", id: "video:x" }, { saved: [] }), null, "an address the account does not know is left to the page it came from");
  const once = { id: "verse:verse:בראשית א א", type: "verse", ref: VERSE.id, title: VERSE.title, link: "/2029/me/research", metadata: { source: "system-frame-2029" } };
  assert.deepEqual([knownItem({ type: "verse", id: once.id }, { history: [once] }).ref, knownItem({ type: "verse", id: once.id }, { history: [once] }).link], [VERSE.ref, null], "a row this window once wrote is put right");
  assert.equal(itemKey(once), itemKey(VERSE), "and it is not offered as a second item");
  const a = await account(), w = a.open(VERSE); await w.press("keep"); await settle(); const sent = a.server.batches.length;
  await w.press("keep"); await w.press("keep"); await settle(); assert.equal(a.server.batches.length, sent); assert.equal(a.server.state.saved.length, 1);
});

test("a remembered item keeps its mark on a quiet return, but not while another journal of the account waits", () => {
  const base = { cart: [BOOK], syncStatus: "local_only", syncPending: 0 }, mine = r => entityIdentity(r) === entityIdentity(BOOK);
  assert.deepEqual([itemReceipt(base, "cart", mine).shown, itemReceipt(base, "cart", mine).confirmed], [true, false]);
  assert.equal(itemReceipt({ ...base, recoveryJournals: [{ key: "k", pendingBatches: 1 }] }, "cart", mine).shown, false);
});

test("5 · a press before the account was read: the mark is the pressed finding's own, and the row the account held stays whole", async () => {
  const held = { id: "phrase:משיח", type: "phrase", ref: "משיח", title: "משיח", metadata: { findingId: "f:358", method: "רגיל", value: 358 } }, pressed = { ...held, metadata: { findingId: "f:352", method: "אטבח", value: 352 } };
  for (const [kind, bucket, list] of [["keep", "library", "saved"], ["add", "cart", "cart"]]) {
    let arrived; const server = { state: applyResearchOps(emptyResearchState(), [makeResearchOp("item_upsert", { bucket, entity: held })]), revision: 41, fail: false, hold: [], held: false, batches: [], reading: new Promise(r => { arrived = r; }) };
    const a = await account({ server }), w = a.open(pressed);
    assert.equal(a.runtime.exportPending().cloudReady, false, "the account is still being read");
    await w.press(kind); assert.equal(w[kind].confirmed, false, `${bucket}: nothing is confirmed before the account answered`);
    server.reading = null; arrived(); await settle(); await settle();
    assert.deepEqual(a.server.state[list].map(x => x.metadata.findingId).sort(), ["f:352", "f:358"], `${bucket}: the account holds both`);
    assert.deepEqual(a.server.state[list].find(x => x.metadata.findingId === "f:358"), held, `${bucket}: the row it held is word for word what it was`);
    assert.equal(a.server.revision, 42); assert.equal(w[kind].confirmed, true, `${bucket}: the pressed finding carries the mark`);
    const other = a.open(held); assert.equal(other[kind].confirmed, true, `${bucket}: and so does the one that was there`);
    w.close(); other.close(); a.runtime.stop();
  }
});
