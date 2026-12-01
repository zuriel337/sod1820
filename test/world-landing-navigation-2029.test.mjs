import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import {
  WORLD_LANDING_VIEW,
  WORLD_KNOWLEDGE_KIND,
  resolveWorldFindingId,
  resolveWorldLandingView,
  resolveWorldKnowledgeKind,
  worldLandingViewLocation,
} from "../src/lib/research/worldLandingNavigation.js";
import { mapUnitEvidenceInput, readMapUnitEvidence } from "../src/lib/research/worldMapUnitEvidence2029.js";

const worldPageSource = readFileSync(new URL("../src/pages/World2029Page.jsx", import.meta.url), "utf8");

test("World opens with a calm beginner view and resolves existing deep links", () => {
  assert.equal(resolveWorldLandingView(), WORLD_LANDING_VIEW.START);
  assert.equal(resolveWorldLandingView({ hash: "#world-sources" }), WORLD_LANDING_VIEW.LIVE);
  assert.equal(resolveWorldLandingView({ hash: "#world-all-convergences" }), WORLD_LANDING_VIEW.CONNECTIONS);
  assert.equal(resolveWorldLandingView({ hash: "#world-source-homes" }), WORLD_LANDING_VIEW.SOURCES);
  assert.equal(resolveWorldLandingView({ hash: "#world-journey-entry" }), WORLD_LANDING_VIEW.JOURNEY);
  assert.equal(resolveWorldLandingView({ hash: "#world-all-research" }), WORLD_LANDING_VIEW.ADMIN);
});

test("World knowledge kinds are stable URL state with a beginner-safe default", () => {
  assert.equal(resolveWorldKnowledgeKind(""), WORLD_KNOWLEDGE_KIND.NUMBERS);
  assert.equal(resolveWorldKnowledgeKind("?kind=languages"), WORLD_KNOWLEDGE_KIND.LANGUAGES);
  assert.equal(resolveWorldKnowledgeKind("?kind=unknown"), WORLD_KNOWLEDGE_KIND.NUMBERS);
  assert.equal(
    worldLandingViewLocation(WORLD_LANDING_VIEW.EXPLORE, "?admin=1", { kind: WORLD_KNOWLEDGE_KIND.CIPHERS }),
    "/world?admin=1&kind=ciphers&view=explore",
  );
  assert.equal(
    worldLandingViewLocation(WORLD_LANDING_VIEW.SOURCES, "?view=explore&kind=media"),
    "/world?view=sources",
  );
});

test("source and finding deep links open only their relevant World projection", () => {
  assert.equal(resolveWorldLandingView({ search: "?source=tzvi-opoc" }), WORLD_LANDING_VIEW.SOURCES);
  assert.equal(resolveWorldLandingView({ search: "?subjectSource=hashmal" }), WORLD_LANDING_VIEW.SOURCES);
  assert.equal(resolveWorldLandingView({ search: "?finding=f-1" }), WORLD_LANDING_VIEW.FINDING);
  assert.equal(resolveWorldLandingView({ search: "?admin=1&finding=f-1" }), WORLD_LANDING_VIEW.ADMIN);
  assert.equal(resolveWorldFindingId({ search: "?finding=abc%2F12" }), "abc/12");
  assert.equal(resolveWorldFindingId({ hash: "#finding-abc%2F12" }), "abc/12");
});

test("World view URLs preserve unrelated context and remove the default view", () => {
  assert.equal(worldLandingViewLocation(WORLD_LANDING_VIEW.CONNECTIONS, "?admin=1"), "/world?admin=1&view=connections");
  assert.equal(worldLandingViewLocation(WORLD_LANDING_VIEW.START, "?admin=1&view=live"), "/world?admin=1");
  assert.equal(worldLandingViewLocation("not-a-view", "?view=live"), "/world");
  assert.equal(worldLandingViewLocation(WORLD_LANDING_VIEW.LIVE, "?subjectSource=zvi&finding=f-1"), "/world?view=live");
  assert.equal(worldLandingViewLocation(WORLD_LANDING_VIEW.FINDING, "?admin=1&finding=f-1&view=admin"), "/world?finding=f-1");
  assert.equal(worldLandingViewLocation(WORLD_LANDING_VIEW.ADMIN, "?finding=f-1"), "/world?finding=f-1&admin=1&view=admin");
});

test("public focused finding uses only the public World reader and keeps exact return", () => {
  const landing = worldPageSource.slice(
    worldPageSource.indexOf("function LiveWorldLanding"),
    worldPageSource.indexOf("function AnchoredWorld"),
  );
  assert.match(landing, /activeView !== WORLD_LANDING_VIEW\.FINDING/);
  assert.match(landing, /fetchWorldPublicFindingById\(focusedPublicFindingId\)/);
  assert.doesNotMatch(landing, /fetchWorldAllResearchProjection\(\)/);
  assert.match(landing, /requestId !== publicFindingRequest\.current/);
  assert.match(landing, /הממצא המבוקש אינו זמין לציבור/);
  assert.match(landing, /לא הוחלף בממצא אחר/);
  assert.match(worldPageSource, /canReturnToBeitMidrash[\s\S]*shell\.returnExact\(\)/);
  assert.doesNotMatch(landing, /fetchWorldFindingReviewPage|admin_convergence_candidates|research_candidates/);
  assert.match(landing, /activeView === WORLD_LANDING_VIEW\.ADMIN \? \(isAdmin/);
});

test("map units reuse a verified spelling and method without copying a finding between occurrences", async () => {
  const bind = (id, textContent) => ({ key: id, evidenceInput: mapUnitEvidenceInput(id, { localName: "section", textContent }) });
  const yaniv = "yamin-smol-2026-5787-1237-1158";
  assert.equal(bind(yaniv, "מאת: שחר. ימין ושמאול תפרצי 2026").evidenceInput, null);
  const first = bind("bennett-salt-covenant-unity-20261119", "ברית מלח. מלח = 78");
  const second = bind("bennett-israel-78", "שנות עצמאות. מלח = 78");
  const record = { id: first.evidenceInput.claims[0][0], phrase: "מלח", ragil: 78,
    is_verified: true, is_published: true, is_encrypted: false };
  const table = {
    select: () => table, in: (column, ids) => {
      assert.equal(column, "id");
      assert.deepEqual(ids, [record.id]);
      return table;
    }, eq: () => table, or: () => table, abortSignal: async () => ({ data: [record] }),
  };
  const client = { from: name => { assert.equal(name, "gematria_words"); return table; } };
  const rows = await readMapUnitEvidence(client, [first, second]);
  assert.deepEqual(rows.map(row => row.evidence.calculations.map(calc => calc.id)), [[record.id], [record.id]]);
  assert.notEqual(rows[0].key, rows[1].key);
  record.is_published = false;
  assert.deepEqual((await readMapUnitEvidence(client, [first]))[0].evidence.calculations, []);
});

test("map documentary units keep only evidence links still present in the exact source unit", async () => {
  const key = "bennett-dead-sea-sequence";
  const postHref = "/post/yam-hamelach-tiferet-geula";
  const evidenceInput = mapUnitEvidenceInput(key, {
    localName: "section", textContent: "יומיים אחרי ים המלח",
    querySelectorAll: () => [postHref, "https://example.org/unreviewed"].map(href => ({ getAttribute: () => href })),
  });
  const [row] = await readMapUnitEvidence({ from: () => assert.fail("documentary evidence needs no calculation read") }, [{ key, evidenceInput }]);
  assert.deepEqual(row.evidence.sources.map(([href]) => href), [postHref]);
  assert.deepEqual(row.evidence.calculations, []);
  assert.equal(row.evidence.pending, null);
});

test("reviewed plain passages reuse the Post reader's source snapshot anchors and reject ambiguity", async () => {
  const { JSDOM } = await import("jsdom");
  const { reviewedMapUnits } = await import("../src/lib/research/worldMapUnitEvidence2029.js");
  const { collectPostLegacyOccurrences2029 } = await import("../src/lib/research/post2029ReadingProjection.js");
  const { document } = new JSDOM().window;
  const first = "<h4>358 = משיח</h4>";
  const second = "<h4>1820 זה סוד י-הוה</h4>";
  const post = { id: 92, slug: "source-post", source: "wordpress", content: first + second };
  const [row] = await reviewedMapUnits(post, document);
  assert.match(row.href, /^\/source-post#post-passage-[a-f0-9]{64}-day-358$/);
  const rendered = document.createElement("div");
  rendered.innerHTML = post.content;
  await collectPostLegacyOccurrences2029(post, rendered);
  assert.equal(rendered.querySelector(`[id="${row.sourceLocator}"]`).textContent, "358 = משיח");
  assert.equal(row.evidenceInput.sources.length, 1);
  assert.deepEqual(await reviewedMapUnits({ ...post, content: first + first + second }, document), []);
  assert.deepEqual(await reviewedMapUnits({ ...post, source: "gpt-draft" }, document), []);
  const [revised] = await reviewedMapUnits({ ...post, content: first + second + "<p>גרסה נוספת</p>" }, document);
  assert.notEqual(revised.href, row.href);
});

test("a source snapshot locator takes precedence over the last reading region of that post", async () => {
  const { resolvePostReadingRegion } = await import("../src/lib/research/post2029ReadingProjection.js");
  const projection = { post: { id: 5018 }, regions: [{ id: "post-story" }] };
  const context = { subject: { type: "post", id: 5018 }, selection: { locator: "#source-region-post-story" } };
  const digest = "a".repeat(64);
  assert.equal(resolvePostReadingRegion(projection, context), "post-story");
  assert.equal(resolvePostReadingRegion(projection, context, `#post-legacy-${digest}-69`), null);
  assert.equal(resolvePostReadingRegion(projection, context, `#post-passage-${digest}-day-358`), null);
});
