import test from "node:test";
import assert from "node:assert/strict";
import { projectSephirotStop, leaveSephirotStop, resumeSephirotStop } from "../src/lib/research/worldJourneyProjection.js";

const sourceRef = "posts:5163";
const post = { id: 5163, source: "uploaded_file", slug: "test" };
const asset = "https://example.invalid/video.mp4";
const item = { sourceRef, videoKey: "first", durationSec: 220, mediaUrl: asset,
  anchor: { id: "thanks", startSec: 207.82, endSec: 209.30 } };
const reader = { kind: "post", post, item, asset, videoKey: "first" };
const stop = { key: "video", allowed: true, subjectId: "tiferet", lens: "soul", focusId: "first",
  sourceRef, evidenceRef: "video:first", revision: "a", locator: "thanks", truthTier: "SOURCE_SUPPORTED", reader };
const view = (patch = {}, options) => projectSephirotStop("video", () => ({ ...stop, ...patch }), options);

test("one approved stop supplies both projections and the existing player", () => {
  const flat = view(), reduced = view({}, { reducedMotion: true });
  assert.deepEqual(flat.compilerInput, reduced.compilerInput);
  assert.equal(flat.compilerInput.targetSchema, "sod1820.scene.v1");
  assert.equal(flat.destination.href, "/post/test");
  assert.equal(flat.destination.player.seekHref, asset + "#t=207.82,209.3");
  assert.equal(flat.animation.signature, view().animation.signature);
  assert.equal(reduced.animation.motion.cueMs, 0);
  assert.equal(flat.animation.truthState, stop.truthTier);
  assert.deepEqual(flat.animation.provenance, flat.compilerInput.provenance);
  assert.deepEqual(flat.compilerInput.sceneRelations, []);
});
test("closed on unreadable, stale, held, incomplete or cross-asset input", () => {
  assert.equal(projectSephirotStop("x"), null);
  for (const patch of [{ key: "other" }, { allowed: false }, { allowed: 1 }, { sourceRef: "posts:5109" },
    { truthTier: "CANDIDATE" }, { truthTier: "ENGINE_MISMATCH" }, { evidenceRef: "" }, { locator: "other" },
    { reader: { ...reader, asset: asset + "x" } }, { reader: { ...reader, videoKey: "second" } },
    { reader: { ...reader, item: { ...item, durationSec: 206 } } },
    { reader: { ...reader, item: { ...item, anchor: { ...item.anchor, endSec: 1 } } } }]) assert.equal(view(patch), null);
});
test("the reader can traverse backwards without reversing or synthesizing a relation", () => {
  const relation = { id: "existing", from: "jacob", to: "tiferet", kind: "related" };
  const input = { relation, focusId: "jacob", evidenceRef: "edges:existing", sourceRef: "edges:existing", reader: { kind: "entity" } };
  assert.equal(view(input).compilerInput.sceneRelations[0].from, "jacob");
  assert.equal(view(input).animation.cues.filter(c => c.kind === "relation_connect").length, 1);
  assert.equal(view({ ...input, relation: { ...relation, to: "other" } }), null);
  assert.equal(view({ ...input, evidenceRef: "candidate" }), null);
});
test("source unit, exact expression, version, method and result survive selection", () => {
  assert.equal(view({ reader: { kind: "post", post, unitId: "unit-1" } }).destination.href, "/post/test?unit=unit-1#unit-1");
  const input = { reader: { kind: "number" }, sourceRef: "fn_method_value", focusId: "474",
    calculation: { expression: "דעת", resultValue: 474, method: "רגיל", versionRef: "1" },
    trace: { input: "דעת", result: 474, method_key: "רגיל", versionRef: "1",
      steps: [{ scope: "letter", token: "ד", contribution: 4, running_subtotal: 4 },
        { scope: "letter", token: "ע", contribution: 70, running_subtotal: 74 },
        { scope: "letter", token: "ת", contribution: 400, running_subtotal: 474 }] } };
  const projected = view(input);
  assert.match(decodeURIComponent(projected.destination.href), /\/number\/474\?focus=דעת&method=רגיל$/);
  assert.equal(projected.animation.cues.filter(c => c.kind === "trace_step_reveal").length, 3);
  for (const change of [{ input: "עד" }, { method_key: "קדמי" }, { versionRef: "2" }, { result: 74 }]) {
    const current = view({ ...input, trace: { ...input.trace, ...change } }, { previousSignature: projected.animation.signature });
    assert.equal(current.animation.cues.some(c => c.kind === "trace_step_reveal"), false);
    assert.equal(current.animation.cues.some(c => c.kind === "result_reveal"), true);
    assert.equal(current.animation.lifecycle.cancelPrevious, true);
  }
});
test("book reader preserves edition and rejects a different page", () => {
  const book = { kind: "book", bookRef: "book:test", href: "/book/test", manifest: { pdfPages: 210 }, page: 204 };
  assert.equal(view({ reader: book, sourceRef: "book:test#p204:figure" }).destination.href, "/book/test?page=204");
  assert.equal(view({ reader: book, sourceRef: "book:test#p203:figure" }), null);
});
test("Back restores exact lens at zero and checks current access again", () => {
  const original = globalThis.window;
  try {
    globalThis.window = { document: { body: {} }, scrollY: 0 };
    const target = { id: "tiferet", hasAttribute: () => true, contains: () => true, getBoundingClientRect: () => ({ top: 0, height: 20 }) };
    assert.ok(leaveSephirotStop(view(), target, "world"));
    const back = resumeSephirotStop(() => stop, "world");
    assert.equal(back.top, 0);
    assert.deepEqual(back.projection.compilerInput, view().compilerInput);
    assert.equal(resumeSephirotStop(() => stop, "other"), null);
    for (const change of [{ revision: "b" }, { filterKey: "other" }, { lens: "body" }, { allowed: false }, { focusId: "other" }])
      assert.equal(resumeSephirotStop(() => ({ ...stop, ...change }), "world"), null);
  } finally { globalThis.window = original; }
});
