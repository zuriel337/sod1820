import test from "node:test";
import assert from "node:assert/strict";
import { discoveryModels, localSpatialPreview, readSpatialAddress, spatialOperationAnchor, spatialSurfaceHref } from "../src/lib/research/worldSpatialAddress2029.js";
import { SPATIAL_MODELS } from "../src/lib/spatialModels.js";
import { isVerifiedMethodTrace } from "../src/lib/research/gematriaTracePresentation.js";

const [keter, cube] = discoveryModels;
const location = href => new URL(href, "http://localhost");
test("world and discovery retain operation, source, camera and expression", () => {
  const start = location(`/world?view=explore&kind=spatial&source=zvi&phrase=ישר&method=מסתתר&spatialResearch=${cube}&spatialPath=3&spatialMode=3d&spatialParts=split&face=2${spatialOperationAnchor(cube,3)}`);
  const local = location(spatialSurfaceHref(start, cube));
  assert.equal(local.pathname, "/spatial-gematria");
  assert.deepEqual(readSpatialAddress(local, cube, 5), {path:3, threeDimensional:true, exploded:true});
  assert.equal(location(spatialSurfaceHref(local, cube, true)).href, start.href);
  const other = location(spatialSurfaceHref(local, keter));
  assert.equal(other.hash, `#spatial-${keter}`);
  assert.deepEqual(readSpatialAddress(other, keter, 1), {path:0, threeDimensional:false, exploded:false});
  assert.equal(other.searchParams.has("face"), false);
  assert.equal(other.searchParams.get("source"), "zvi");
});

test("entry without a model opens the world shelf and never adopts a foreign host", () => {
  const url = location(spatialSurfaceHref(new URL("https://example.org/?kind=other"), null, true));
  assert.equal(url.href, "http://localhost/world?kind=spatial&view=explore#world-spatial-research");
  assert.equal(localSpatialPreview("localhost"), false);
  assert.equal(localSpatialPreview("example.org"), false);
});

test("the two discovery structures retain the original declared operations", () => {
  const [first, second] = discoveryModels.map(slug => SPATIAL_MODELS.find(m => m.slug === slug));
  assert.equal(first.value, 620);
  assert.deepEqual(first.spatial.operations.map(op => op.expression), ["20 × 31"]);
  assert.equal(second.value, 3060);
  assert.equal(second.spatial.operations.length, 5);
  assert.equal(second.spatial.operations[0].expression, "510 × 6");
  assert.equal(second.spatial.operations[3].expression, "765 × 4");
});

test("the shared trace verifier rejects a cross-method, stale or inconsistent result", () => {
  const expression = "ישר גדי איזנקוט";
  const expected = {expression, methodKey:"מסתתר", expectedValue:599};
  const trace = { input:expression, method_key:"מסתתר", result:599,
    verification:{parity:true, trace_value:599, canonical_value:599} };
  assert.ok(isVerifiedMethodTrace(trace, expected));
  for (const change of [{methodKey:"רגיל"}, {expectedValue:710}, {expression:"ישר"}]) {
    assert.equal(isVerifiedMethodTrace(trace, {...expected, ...change}), false);
  }
  assert.equal(isVerifiedMethodTrace({...trace, verification:{...trace.verification, parity:false}}, expected), false);
});
