import test, { after } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

// Load the actual JSX through Vite rather than testing a duplicate of the UI.
const server = await createServer({ logLevel: "silent", appType: "custom", server: { middlewareMode: true } });
const { default: NumberZviPublicResearch2029, validFindingHref, validSourceHref } =
  await server.ssrLoadModule("/src/components/number2029/NumberZviPublicResearch2029.jsx");
const { default: NumberLivingWorld2029 } =
  await server.ssrLoadModule("/src/components/number2029/NumberLivingWorld2029.jsx");
after(async () => server.close());

const id = "00edc0d8-b792-45d9-aa86-d04b44600a3f";
const other = "a1e00000-0000-4000-8000-000000000001";
const sourceId = "e720a119-00e7-4e27-8c8a-d8671ae7b474";
const source = `/world?view=sources&source=tzvi-opoc&sourceRef=channel_updates%3A${sourceId}#source-occurrence-${sourceId}`;

test("public finding links bind the exact row and do not accept other targets", () => {
  assert.equal(validFindingHref(`/world?finding=${id}`, id), true);
  for (const href of [
    `/world?finding=${other}`, `https://outside.example/world?finding=${id}`,
    `/world?finding=${id}&finding=${other}`, `/world?finding=${id}&next=/private`,
    `/world?finding=${id}#unexpected`, "/world?finding=missing",
  ]) assert.equal(validFindingHref(href, id), false, href);
});

test("source links require the exact public source location, not a guessed or external URL", () => {
  assert.equal(validSourceHref(source), true);
  for (const href of [
    source.replace(sourceId, other),
    source.replace("tzvi-opoc", "other"),
    source + "&private=1",
    "https://outside.example/world?view=sources",
    "/world?view=sources&source=tzvi-opoc&sourceRef=missing",
  ]) assert.equal(validSourceHref(href), false, href);
});

test("an explicit numeric zero is accepted and initial render makes no request", () => {
  let calls = 0;
  const markup = renderToStaticMarkup(React.createElement(MemoryRouter, null,
    React.createElement(NumberZviPublicResearch2029, {
      value: 0,
      reader: () => { calls += 1; throw new Error("unexpected request"); },
      clientFactory: () => { calls += 1; throw new Error("unexpected client"); },
    })));
  assert.match(markup, /הצגת ממצאים למספר/);
  assert.equal(calls, 0);
  const invalid = renderToStaticMarkup(React.createElement(MemoryRouter, null,
    React.createElement(NumberZviPublicResearch2029, { value: null })));
  assert.equal(invalid, "");
});

test("all-source navigation accepts exact native gallery and public Post paths only", () => {
  assert.equal(validSourceHref(`/world?view=gallery&gallery=29&image=${id}#gallery-source-${id}`), true);
  assert.equal(validSourceHref("/post/public-source"), true);
  for (const href of ["/post/public-source?private=1", "/post/%2fprivate", "//outside.test/post/name",
    `/world?view=gallery&gallery=29&image=${id}#gallery-source-${other}`,
    `/world?view=gallery&gallery=29&image=${id}&image=${other}#gallery-source-${id}`]) {
    assert.equal(validSourceHref(href), false);
  }
});

test("the real number page places the entry inside the existing source section", async () => {
  const stream = await renderToReadableStream(React.createElement(MemoryRouter, null,
    React.createElement(NumberLivingWorld2029, { root: 224 })));
  await stream.allReady;
  const markup = await new Response(stream).text();
  const sourceSection = markup.indexOf('id="number-content-live"');
  const zvi = markup.indexOf("המספר בעולם", sourceSection);
  const depthGates = markup.indexOf('class="sod29-lw-depth-gates"');
  assert.ok(sourceSection >= 0 && zvi > sourceSection && depthGates > zvi);
  assert.match(markup.slice(zvi, depthGates), /המספר בעולם/);
});

test("stored claims and exact numeric targets work without treating arbitrary engine values as evidence", async () => {
  const { storedPublicFindingNumberMatch } = await server.ssrLoadModule("/src/lib/research/worldPublicFindingReader.js");
  assert.equal(storedPublicFindingNumberMatch({ value: 0 }, 0, true), "stored-value");
  const atomic = { engine_verified: true, engine_detail: { scope: "direct_atomic_claims_only", verification_state: "match",
    claims: [{ state: "match", claimed_value: 1372, engine_value: 1372 }] } };
  assert.equal(storedPublicFindingNumberMatch(atomic, 1372, true), "verified-source-claim");
  assert.equal(storedPublicFindingNumberMatch(atomic, 1372), null);
  assert.equal(storedPublicFindingNumberMatch({ ...atomic, engine_verified: false }, 1372, true), null);
  const compound = { engine_verified: true, engine_detail: { compound: { kind: "number-product-equals-phrase",
    status: "ENGINE_VERIFIED_COMPOSITE", computedTotal: 441, operand: { ok: true, status: "verified", value: 441 } } } };
  assert.equal(storedPublicFindingNumberMatch(compound, 441, true), "verified-source-claim");
  assert.equal(storedPublicFindingNumberMatch({ engine_verified: true, engine_detail: { alternative: { regular: 441 } } }, 441, true), null);
  assert.equal(storedPublicFindingNumberMatch({ meta: { ext: { wa_channel_intake: { tree_matches: [
    { type: "number", key: "1372" },
  ] } } } }, 1372, true), "documented-number-target");
});

test("a Number to World link carries an exact number, type and researcher with a same-number return", async () => {
  const { numberWorldScope, numberWorldHref, safeNumberWorldReturn, worldOrbitReturnHref } =
    await server.ssrLoadModule("/src/lib/research/numberWorldMaterial2029.js");
  const returnTo = "/number/1820#number-world-public-sources--tzvi-opoc";
  const orbit = "c2eaec59-0a50-4ab6-93ab-6597e4423266";
  const result = new URL(numberWorldHref({ value: 1820, kind: "sources", researcher: "tzvi-opoc", returnTo, orbit }), "https://example.test");
  assert.deepEqual(numberWorldScope(result.search), { value: 1820, kind: "sources", researcher: "tzvi-opoc" });
  assert.equal(safeNumberWorldReturn(result.searchParams.get("returnTo"), 1820), returnTo);
  assert.equal(worldOrbitReturnHref(result.searchParams.get("orbit")), `/world?orbit=${orbit}#world-orbit-finding-${orbit}`);
  assert.equal(worldOrbitReturnHref("//other.example"), null);
  for (const href of ["//elsewhere.test/number/1820#number-deep-view", "/number/233#number-deep-view", "/number/1820#unrelated"]) {
    assert.equal(safeNumberWorldReturn(href, 1820), null);
  }
});

test("exact channel sources preserve identity and distinguish an outage, a missing row and withheld publication", async () => {
  const { readWorldExactSources } = await server.ssrLoadModule("/src/lib/research/worldExactSourceReader2029.js");
  const accessible = "3728b380-7890-4000-9000-000000000001";
  const withheld = "3728b380-7890-4000-9000-000000000002";
  const missing = "3728b380-7890-4000-9000-000000000003";
  const refs = [accessible, withheld, missing].map((id) => `channel_updates:${id}`);
  const fake = (data, error = null) => ({ from(table) {
    assert.equal(table, "channel_updates");
    return { select() { return {
      eq(column, id) { assert.equal(column, "id"); assert.equal(id, accessible); return { data, error }; },
      in(column, ids) { assert.equal(column, "id"); assert.ok(ids.length && ids.every((id) => refs.includes(`channel_updates:${id}`))); return { data, error }; },
    }; } };
  } });
  const publicRow = { id: accessible, status: "live", credit: "צבי", text: "<p>מקור ישן לבדיקה</p>", created_at: "2025-05-01T00:00:00Z" };
  const result = await readWorldExactSources(refs, { client: fake([publicRow]), adminClient: fake([{ id: withheld }]) });
  assert.equal(result.get(refs[0]).source.text, "מקור ישן לבדיקה");
  assert.deepEqual(result.get(refs[1]), { state: "access_filtered" });
  assert.deepEqual(result.get(refs[2]), { state: "missing_record" });
  const publicOnly = await readWorldExactSources(refs, { client: fake([publicRow]) });
  assert.deepEqual(publicOnly.get(refs[1]), { state: "no_public_row" });
  const failure = await readWorldExactSources(refs.slice(0, 1), { client: fake(null, new Error("temporary")) });
  assert.deepEqual(failure.get(refs[0]), { state: "read_failed" });
});
