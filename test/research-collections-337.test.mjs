// Package 12.5: a reader creates a collection and puts saved items in it, over the provider's own reducer.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { applyResearchOps, emptyResearchState, entityRef, makeResearchOp } from "../src/lib/research/researchSyncState.js";

const { window } = new JSDOM("<!doctype html><main></main>");
Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
const React = (await import("react")).default;
const { createRoot } = await import("react-dom/client");
const outfile = resolve(`.test-research-collections-${process.pid}.mjs`);
await build({ entryPoints: [new URL("../src/components/userCenter/ResearchCollections2029.jsx", import.meta.url).pathname], bundle: true, format: "esm",
  platform: "node", outfile, external: ["react"], jsx: "automatic", logLevel: "silent" });
const { default: Collections, CollectionPicker2029: Picker } = await import(pathToFileURL(outfile).href);
fs.rmSync(outfile, { force: true });

const items = [{ id: "phrase:משיח", type: "phrase", ref: "משיח", title: "משיח" }, { id: "number:424", type: "number", ref: 424, title: "424" }];
async function open({ refuse = false, syncStatus = "synced" } = {}) {
  const host = document.createElement("div"), root = createRoot(host), opened = [];
  document.body.replaceChildren(host);
  const box = { state: { ...emptyResearchState(), saved: structuredClone(items) }, syncStatus, syncPending: 0, host, opened, n: 0 };
  const commit = op => { box.state = applyResearchOps(box.state, [op]); return true; };
  const research = () => ({ ...box.state, syncStatus: box.syncStatus, syncPending: box.syncPending,
    addCollection: name => { if (refuse) return null; const id = `c${++box.n}`; return commit(makeResearchOp("collection_add", { collection: { id, name } })) && id; },
    updateCollection: (id, patch) => !refuse && commit(makeResearchOp("collection_update", { id, patch })),
    removeCollection: id => !refuse && commit(makeResearchOp("collection_remove", { id })),
    assignCollection: (itemId, coll) => { const item = box.state.saved.find(row => row.id === itemId);
      return !refuse && !!item && commit(makeResearchOp("collection_assign", { entity_type: item.type, entity_ref: entityRef(item), coll_id: coll })); } });
  box.draw = () => React.act(async () => root.render(React.createElement(React.Fragment, null,
    React.createElement(Collections, { research: research(), onOpen: item => opened.push(item.id), empty: "אין אוספים" }),
    box.state.saved.map(item => React.createElement(Picker, { key: item.id, item, research: research() })))));
  box.type = async text => { const input = host.querySelector("input");
    await React.act(async () => { Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, text); input.dispatchEvent(new window.Event("input", { bubbles: true })); }); };
  box.submit = async () => { await React.act(async () => host.querySelector("form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }))); await box.draw(); };
  box.choose = async (at, value) => { const select = host.querySelectorAll("select")[at];
    await React.act(async () => { select.value = value; select.dispatchEvent(new window.Event("change", { bubbles: true })); }); await box.draw(); };
  await box.draw();
  return box;
}

test("with no collections there is a name field and no empty choice beside the items", async () => {
  const { host } = await open();
  assert.equal(host.querySelectorAll("select").length, 0);
  assert.equal(host.querySelector("button[type=submit]").disabled, true);
  assert.match(host.textContent, /אין אוספים/);
});

test("create, add, move out: the item stays saved and is in one collection", async () => {
  const box = await open();
  await box.type("  משיח   וגאולה "); await box.submit();
  assert.deepEqual(box.state.collections.map(c => c.name), ["משיח וגאולה"]);
  assert.equal(box.host.querySelector("input").value, "");
  await box.choose(1, "c1");
  assert.deepEqual(box.state.saved.map(item => item.coll ?? null), [null, "c1"]);
  assert.match(box.host.querySelector("summary").textContent, /1 שמורים/);
  await React.act(async () => box.host.querySelector("details button").click());
  assert.deepEqual(box.opened, ["number:424"]);
  await box.choose(1, "");
  assert.equal(box.state.saved.length, 2);
  assert.equal(box.state.saved[1].coll ?? null, null);
});

test("a repeated or empty name makes nothing", async () => {
  const box = await open();
  await box.type("גאולה"); await box.submit();
  await box.type(" גאולה "); await box.submit();
  assert.equal(box.state.collections.length, 1);
  assert.match(box.host.textContent, /כבר יש אוסף בשם הזה/);
  await box.type("   "); await box.submit();
  assert.equal(box.state.collections.length, 1);
});

test("nothing is called saved before the account has it, and a refusal is said", async () => {
  const waiting = await open({ syncStatus: "syncing" });
  await waiting.type("א"); await waiting.submit();
  assert.match(waiting.host.textContent, /ממתין לסנכרון/);
  assert.doesNotMatch(waiting.host.textContent, /נשמר בחשבון/);
  waiting.syncStatus = "synced"; await waiting.draw();
  assert.match(waiting.host.textContent, /האוסף נשמר בחשבון/);
  const refused = await open({ refuse: true });
  await refused.type("א"); await refused.submit();
  assert.match(refused.host.textContent, /האוסף לא נוצר/);
});

const press = async (box, name) => { const button = [...box.host.querySelectorAll("details button")].find(node => node.textContent === name); assert.ok(button, name);
  await React.act(async () => button.click()); await box.draw(); };
const rename = async (box, text) => { await press(box, "שינוי שם"); const input = box.host.querySelector("details input");
  await React.act(async () => { Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, text); input.dispatchEvent(new window.Event("input", { bubbles: true })); });
  await React.act(async () => box.host.querySelector("details form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }))); await box.draw(); };

test("a collection gets a new name, never one that is taken", async () => {
  const box = await open();
  for (const name of ["משיח", "גאולה"]) { await box.type(name); await box.submit(); }
  await rename(box, " אור  הגאולה ");
  assert.deepEqual(box.state.collections.map(c => c.name), ["אור הגאולה", "גאולה"]);
  await rename(box, "גאולה");
  assert.deepEqual(box.state.collections.map(c => c.name), ["אור הגאולה", "גאולה"]);
  assert.match(box.host.querySelector("details").textContent, /כבר יש אוסף בשם הזה/);
});

test("removing a collection asks first and keeps its items saved", async () => {
  const box = await open();
  await box.type("משיח"); await box.submit(); await box.choose(0, "c1");
  await press(box, "מחיקה");
  assert.equal(box.state.collections.length, 1, "the first press only asks");
  await press(box, "ביטול"); await press(box, "מחיקה"); await press(box, "מחיקת האוסף");
  assert.equal(box.state.collections.length, 0);
  assert.deepEqual(box.state.saved.map(item => [item.id, item.coll ?? null]), [["phrase:משיח", null], ["number:424", null]]);
});
