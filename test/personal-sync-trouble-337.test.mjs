// The personal area resolves a conflict between this device and the account by one press, and never calls an unread treasury empty (072593a4, packages 8 and 12).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { makeResearchOp } from "../src/lib/research/researchSyncState.js";

const { window } = new JSDOM("<!doctype html><main></main>");
Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
const React = (await import("react")).default;
const { createRoot } = await import("react-dom/client");
const outfile = resolve(`.test-sync-trouble-${process.pid}.mjs`);
const frame = { name: "frame", setup(b) {
  b.onResolve({ filter: /SystemFrame2029\.jsx$/ }, () => ({ path: "frame", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ loader: "jsx", resolveDir: resolve("."), contents: 'import React from "react"; export const FrameState = ({ kind, title, action, children }) => <section data-kind={kind}><h3>{title}</h3><p>{children}</p>{action}</section>;' }));
} };
await build({ entryPoints: [new URL("../src/components/experience2029/SyncTrouble2029.jsx", import.meta.url).pathname], bundle: true, format: "esm", platform: "node", outfile, external: ["react"], jsx: "automatic", logLevel: "silent", plugins: [frame] });
const { default: SyncTrouble } = await import(pathToFileURL(outfile).href);
fs.rmSync(outfile, { force: true });

const add = makeResearchOp("item_upsert", { bucket: "library", entity: { id: "number:358", type: "number", ref: 358, title: "358" } });
const remove = makeResearchOp("item_delete", { bucket: "library", entity_type: "number", entity_ref: "358" });
async function show({ syncStatus, ops = [add], answer = true }) {
  const host = document.createElement("div"), calls = []; document.body.replaceChildren(host);
  const research = { syncStatus, exportPendingResearch: () => ({ queue: [{ ops }], inflight: null }),
    resolveResearchSyncConflict: async value => { calls.push(["resolve", value]); return answer; }, retryResearchSync: async () => { calls.push(["retry"]); return answer; } };
  await React.act(async () => createRoot(host).render(React.createElement(SyncTrouble, { research })));
  return { host, calls, press: () => React.act(async () => host.querySelector("button").click()) };
}

test("a conflict of added items is joined to the account's version by one press", async () => {
  const { host, calls, press } = await show({ syncStatus: "conflict" });
  assert.match(host.textContent, /המכשיר והחשבון אינם באותה גרסה/); assert.match(host.textContent, /לא נמחק דבר/);
  await press();
  assert.deepEqual(calls, [["resolve", { confirm: true, action: "reapply" }]]);
});

test("a waiting removal is never applied by itself, so no press is offered", async () => {
  const { host } = await show({ syncStatus: "conflict", ops: [add, remove] });
  assert.equal(host.querySelector("button"), null); assert.match(host.textContent, /פעולת מחיקה/);
});

test("a plain failure is tried again, a refusal is said, and nothing is called empty", async () => {
  const { host, calls, press } = await show({ syncStatus: "error", answer: false });
  assert.doesNotMatch(host.textContent, /עוד לא שמרת/);
  await press();
  assert.deepEqual(calls, [["retry"]]); assert.match(host.textContent, /הסנכרון לא הושלם/);
});
