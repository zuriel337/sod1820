// From the cipher to an exact Hall tool and back (ZURIEL 29.12.2026). The hand-over is the Hall's own (toLab), the snapshot is the cipher's own: this file
// adds no mechanism. A gap that belongs to a file of another owner stands here as `todo`: it fails today, and turns into a guard when its owner closes it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildElsMatrixShareUrl, readElsMatrixShare } from "../src/lib/elsMatrixShare.js";
import { savedMatrixToItem, savedMatrixWorkspaceHref } from "../src/lib/elsSavedMatrix.js";
import { captureElsResearchReturn, elsResearchReturnLoad } from "../src/lib/research/elsResearchReturnSnapshot.js";
import { copyElsResearchReturn } from "../src/lib/research/elsMatrixReadingSavedResult.js";
import { captureElsLayered, elsSnapshotBase, readElsLayered } from "../src/lib/research/elsLayeredSnapshot.js";
import { toLab } from "../src/lib/research/hallFocus2029.js";
import { buildExactReturnPatch, createResearchContext, normalizeResearchContext, researchReturnTargets } from "../src/lib/research/researchContext.js";
import { continueResearchPathContext } from "../src/lib/research/researchPathRuntime.js";

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), SITE = "https://local.invalid";
const state = (skip = 50) => ({ status: "ok", term: "תורה", termRaw: "תורה", scope: "torah", verification: { state: "MATCH", corpus_id: "fixture" },
  axis: { hitId: `${skip}_-1_5005`, start: 5005, skip, length: 4 }, geometry: { S: skip, r0: 90, r1: 110, c0: 0, cw: 40 },
  ui: { ctxR: 2, windowSize: "medium", windowRequested: "medium", zoom: 1.6, fit: false, heat: true, niqqud: true, hideMain: true, showN: 3, findingRadius: 8 },
  findings: [{ t: "אמת", color: "#112233", shown: ["49_-1_5025"], sourceHits: [{ selected: true, hitId: "1_1_5050" }] }] });
const subject = { id: "els:תורה", type: "els", label: "תורה", href: "/code?q=תורה" }, projection = { kind: "row-spacing", width: 20, rowGap: 2, r0: 240, r1: 260, c0: 3, c1: 19 };
const inside = url => { const { pathname, search, hash } = new URL(url); return pathname + search + hash; };
const hand = href => toLab({ word: "תורה", method: "רגיל", space: "cross" }, { href, label: "הצופן · תורה", subject, lens: "els", dimensions: { matrixProfile: "classic" } }, null);
// What a refresh leaves: the context as text, read by the same normaliser.
const refreshed = context => normalizeResearchContext(JSON.parse(JSON.stringify(context)));

test("an unsaved cipher: to the exact Hall tool, a refresh there, and back to the same finding, axis, window and marks", () => {
  const pass = hand(inside(buildElsMatrixShareUrl(state(), SITE)));
  const tool = new URL(pass.to, SITE).searchParams; assert.deepEqual([tool.get("lab"), tool.get("q"), tool.get("in")], ["methods", "תורה", "cross"]);
  const there = refreshed(createResearchContext(pass.patch)), back = researchReturnTargets(there, pass.to).previous;
  assert.equal(back.label, "הצופן · תורה"); assert.equal(back.href, pass.patch.returnTo.href);
  const { loadItem } = readElsMatrixShare(new URL(back.href, SITE).hash);
  assert.deepEqual([loadItem.term, loadItem.hitId, loadItem.dir, loadItem.skip, loadItem.start, loadItem.corpusId], ["תורה", "50_-1_5005", -1, 50, 5005, "fixture"]);
  assert.deepEqual(loadItem.words, [{ t: "אמת", color: "#112233", sh: ["49_-1_5025"], sourceShown: ["1_1_5050"] }]);
  assert.deepEqual(loadItem.searchWindow, { ctxR: 2, windowColumns: 40, windowSize: "medium", windowRequested: "medium" });
  assert.deepEqual(loadItem.view, { fit: false, heat: true, niqqud: true, zoom: 1.6, showN: 3, findingRadius: 8 }); assert.equal(loadItem.hideMain, true);
  const patch = buildExactReturnPatch(there); assert.equal(patch.lens, "els"); assert.deepEqual(patch.subject, there.returnTo.subject); assert.equal(patch.returnTo, null);
});

test("a saved cipher goes and comes back by its own address, so the open record and its profile stay the same", () => {
  for (const [row, href] of [[{ id: "r 1" }, "/code?record=r%201&mode=research"], [{ id: "x", slug: "abc" }, "/code?cipher=abc&mode=research"]]) {
    const pass = hand(savedMatrixWorkspaceHref(row, "research"));
    assert.equal(researchReturnTargets(refreshed(createResearchContext(pass.patch)), pass.to).previous.href, href);
  }
});

test("the address of the tool carries the word only; the exact cipher travels in the way back, not to the server", () => {
  const pass = hand(inside(buildElsMatrixShareUrl(state(), SITE)));
  assert.doesNotMatch(pass.to, /els-matrix|5005/); assert.match(pass.patch.returnTo.href, /^\/code\?mode=classic#els-matrix=/);
});

test("the return snapshot itself keeps the row fold", () => {
  const load = elsResearchReturnLoad({ returnSnapshot: captureElsResearchReturn(state(60), projection), origin: { term: "תורה", corpus: "torah", corpusId: "fixture", skip: 60, dir: -1, start: 5005 } });
  assert.deepEqual(load.matrixProjection, projection);
});

test("the caller chooses the profile of the way back: the same snapshot opens in the research profile too", () => {
  const url = new URL(buildElsMatrixShareUrl(state(), SITE)); url.searchParams.set("mode", "research");
  const pass = hand(inside(url.href)), back = new URL(researchReturnTargets(refreshed(createResearchContext(pass.patch)), pass.to).previous.href, SITE);
  assert.equal(back.searchParams.get("mode"), "research"); assert.equal(readElsMatrixShare(back.hash).loadItem.hitId, "50_-1_5005");
  const page = read("src/pages/Els2029Page.jsx"), research = page.indexOf('requested === "research"'), shared = page.indexOf('directSavedOpen || sharedMatrix.present');
  assert.ok(research > 0 && research < shared, "an asked profile comes before the profile of a link");
});

// Gaps, each in a file of another owner.
const has = (files, pattern) => files.some(file => pattern.test(read(file)));
test("GAP cipher: a link and a way back keep the row fold", { todo: "sanitize in elsMatrixShare.js drops matrixProjection" }, () => {
  const url = new URL(buildElsMatrixShareUrl(state(60), SITE)), value = JSON.parse(Buffer.from(url.hash.slice("#els-matrix=".length), "base64url").toString("utf8"));
  const { loadItem } = readElsMatrixShare("#els-matrix=" + Buffer.from(JSON.stringify({ ...value, matrixProjection: projection })).toString("base64url"));
  assert.equal(loadItem.hitId, "60_-1_5005"); assert.deepEqual(loadItem.matrixProjection, projection);
});
test("GAP cipher: a saved cipher opens with its row fold", { todo: "the save writes no fold, and savedMatrixToItem passes none" }, () => {
  assert.deepEqual(savedMatrixToItem({ search_term: "תורה", skip_distance: 60, start_index: 5005, direction: "back", corpus_id: "fixture", positions: { findings: [], matrixProjection: projection } }).matrixProjection, projection);
});
test("GAP cipher: a save writes layer height, range, chosen letter and layered view", { todo: "TzofenEmbed.jsx and ElsSavePanel2029.jsx write no layered part" }, () => {
  assert.ok(has(["src/components/TzofenEmbed.jsx", "src/components/experience2029/ElsSavePanel2029.jsx"], /withElsLayered/));
});
test("GAP cipher: a saved discovery keeps the layered part", { todo: "copyElsResearchReturn rebuilds the snapshot from known fields" }, () => {
  const snapshot = captureElsResearchReturn(state()), layered = captureElsLayered(snapshot, { geometry: state().geometry });
  assert.equal(readElsLayered(layered, elsSnapshotBase(snapshot)).status, "ok");
  assert.deepEqual(copyElsResearchReturn({ ...snapshot, layered }, { term: "תורה", corpus: "torah", corpusId: "fixture", skip: 50, dir: -1, start: 5005 }).layered, layered);
});
test("GAP cipher: the cipher offers a passage to a Hall tool", { todo: "no caller of toLab in the cipher" }, () => {
  assert.ok(has(["src/components/experience2029/ElsNativeClassic2029.jsx", "src/pages/Els2029Page.jsx", "src/components/TzofenEmbed.jsx"], /hallFocus2029/));
});
test("GAP journeys: starting a journey in the tool does not write an unsaved cipher into the journey", { todo: "continueResearchPathContext takes returnTo.href with its fragment" }, () => {
  const pass = hand(inside(buildElsMatrixShareUrl(state(), SITE))), started = continueResearchPathContext(createResearchContext(pass.patch), { href: pass.to });
  assert.equal(started.ok, true); assert.doesNotMatch(JSON.stringify(started.context.journey.pendingSteps), /els-matrix/);
});
