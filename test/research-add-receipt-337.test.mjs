// "Added to the research" is said only after the server confirmed it (foundation 14). One place words it; every surface asks that place.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { listSaveNotice, researchAddNotice, saveIndicatorPhase, useResearchAdd2029 } from "../src/lib/research/personalSaveIndicator.js";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const item = { id: "book:1", type: "book", ref: "1" };
function screen(first) {
  let view, props = first;
  const Probe = next => { view = useResearchAdd2029(next); return null; };
  let root; act(() => { root = TestRenderer.create(React.createElement(Probe, props)); });
  return { get: () => view, click: () => act(() => { view.add(); }), set: next => { props = { ...props, ...next }; act(() => root.update(React.createElement(Probe, props))); } };
}
const runtime = over => ({ cart: [], syncStatus: "synced", syncPending: 0, addToResearch: () => true, ...over });

test("a click that this device accepted waits; the word appears with the server's receipt", () => {
  const s = screen({ research: runtime(), entity: item, owner: "a" });
  assert.equal(s.get().notice, "");
  s.click(); s.set({ research: runtime({ cart: [item], syncStatus: "pending", syncPending: 1 }) });
  assert.equal(s.get().notice, "ממתין לאישור מהשרת…");
  s.set({ research: runtime({ cart: [item], syncStatus: "syncing", syncPending: 1 }) }); assert.equal(s.get().phase, "saving");
  s.set({ research: runtime({ cart: [item] }) }); assert.equal(s.get().notice, "נוסף למחקר בחשבון ✓");
});

test("a server that did not answer is named, and the next click sends the waiting queue again without adding twice", () => {
  let added = 0, retried = 0;
  const calls = { addToResearch: () => { added++; return true; }, retryResearchSync: () => { retried++; return Promise.reject(new Error("offline")); } };
  const s = screen({ research: runtime(calls), entity: item, owner: "a" });
  s.click(); s.set({ research: runtime({ ...calls, cart: [item], syncStatus: "error", syncPending: 1 }) });
  assert.equal(s.get().failed, true); assert.match(s.get().notice, /השרת לא אישר/); assert.doesNotMatch(s.get().notice, /נוסף למחקר/);
  s.click(); assert.deepEqual([added, retried], [1, 1]);
  s.set({ research: runtime({ ...calls, cart: [item] }) }); assert.equal(s.get().phase, "confirmed");
});

test("a refused click fails, a device-only research says so, and another item or account starts clean", () => {
  const s = screen({ research: runtime({ addToResearch: () => false }), entity: item, owner: "a" });
  s.click(); assert.equal(s.get().failed, true); assert.notEqual(s.get().notice, "");
  s.set({ owner: "b" }); assert.equal(s.get().notice, "");
  s.set({ owner: "a", entity: { ...item, id: "book:2", ref: "2" } }); assert.equal(s.get().notice, "");
  assert.equal(researchAddNotice({ phase: "saving", syncStatus: "local_only" }), "נוסף במכשיר הזה בלבד.");
  const empty = screen({ research: undefined, entity: null }); assert.equal(empty.get().inResearch, false); empty.click(); assert.equal(empty.get().failed, true);
});

test("an item that was already in the research says nothing by itself", () => {
  assert.equal(screen({ research: runtime({ cart: [item], syncStatus: "error", syncPending: 2 }), entity: item, owner: "a" }).get().notice, "");
});

test("the writer's page follows the server after a save: waiting, silent once confirmed, and the real reason when it failed", () => {
  const words = (saved, syncStatus, syncPending, attempt = "saving") => listSaveNotice({ phase: saveIndicatorPhase({ saved, syncStatus, syncPending, attempt }), syncStatus, syncPending });
  assert.equal(words(true, "pending", 1), "ממתין לאישור מהשרת…");
  assert.equal(words(true, "synced", 0), "", "the button itself says saved");
  assert.match(words(true, "error", 1), /השרת לא אישר/);
  assert.notEqual(words(false, "synced", 0, "failed"), "", "a refused click is said");
  const page = readFileSync("src/components/contributor2029/ContributorReadingController2029.jsx", "utf8");
  assert.match(page, /listSaveNotice\(\{ phase: saveIndicatorPhase\(/); assert.doesNotMatch(page, /נשמר במכשיר · מסתנכרן/);
});

// Who still turns the provider's boolean into a sentence of its own. The list only shrinks.
const DIRECT = {
  "src/components/NameMultiSearch.jsx": "says nothing after the click",
  "src/components/experience2029/SystemFrame2029.jsx": "the frame, loaded by every page: its budget and its look are the owner's",
  "src/lib/research/ResearchProvider.jsx": "the action itself",
  "src/lib/research/useUniversalWorkspace.js": "World: paused by the owner",
  "src/pages/Heichal2029Page.jsx": "says nothing after the click; a new line in the Hall needs the owner's look",
};
test("no other surface adds to the research by its own words", () => {
  const files = execFileSync("git", ["ls-files", "src"], { encoding: "utf8" }).split("\n").filter(f => /\.jsx?$/.test(f) && !/\.test\./.test(f));
  const direct = files.filter(f => /addToResearch\s*(\?\.)?\(/.test(readFileSync(f, "utf8").replace(/\/\/.*$/gm, ""))).filter(f => f !== "src/lib/research/personalSaveIndicator.js");
  assert.deepEqual(direct.sort(), Object.keys(DIRECT).sort());
});

test("World selection and finding use the same owner-scoped receipt and personal save control", () => {
  for (const file of ["src/components/research/WorldReaderActions2029.jsx", "src/pages/World2029Page.jsx"]) {
    const source = readFileSync(file, "utf8");
    assert.match(source, /useResearchAdd2029\(\{ research, entity, owner: (auth\.)?user\?\.id \}\)/);
    assert.match(source, /data-research-add=\{adding.phase\}>\{adding.notice\}/);
    assert.match(source, /<PersonalSaveButton2029 entity=\{entity\} royal/);
    assert.doesNotMatch(source, /research\.saveItem\(|הפריט נוסף/);
  }
});
