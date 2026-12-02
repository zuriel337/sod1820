import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

import { fetchWorldPublicFindingById, fetchWorldPublicFindingsPage } from "../src/lib/research/worldPublicFindingReader.js";

function clientFor(tables) {
  const calls = [];
  const client = {
    from(table) {
      const call = { table, select: null, filters: [], limit: null };
      calls.push(call);
      const result = tables[table] ?? { data: null, error: null };
      const builder = {
        select(fields) { call.select = fields; return builder; },
        eq(column, value) { call.filters.push(["eq", column, value]); return builder; },
        in(column, value) { call.filters.push(["in", column, value]); return builder; },
        contains(column, value) { call.filters.push(["contains", column, value]); return builder; },
        like(column, value) { call.filters.push(["like", column, value]); return builder; },
        not(column, operator, value) { call.filters.push(["not", column, operator, value]); return builder; },
        or(value) { call.filters.push(["or", value]); return builder; },
        order() { return builder; },
        limit(value) { call.limit = value; return builder; },
        maybeSingle() { return Promise.resolve(result); },
        then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
      };
      return builder;
    },
  };
  return { client, calls };
}

test("a batch opens public verified findings across its documented sources without reading other batches", async () => {
  const batchKey = "TZVI_SCOPE_B01";
  const a = "00000000-0000-4000-8000-000000000011", b = "00000000-0000-4000-8000-000000000012";
  const row = (id, sourceId, taskKey, extra = {}) => finding({
    id: `00000000-0000-4000-8000-${id}`, source_ref: `channel_updates:${sourceId}`,
    meta: { ext: { presentation: { statement_role: "research_statement" }, corpus_batch: { task_key: taskKey } } },
    ...extra,
  });
  const { client, calls } = clientFor({
    world_contributor_research_v1: { data: [
      row("000000000021", a, batchKey), row("000000000022", b, batchKey),
      row("000000000023", b, "UNRELATED"), row("000000000024", b, batchKey, { privacy_scope: "private" }),
    ] },
    channel_updates: { data: [a, b].map((id) => ({ id, status: "live" })) },
  });
  const page = await fetchWorldPublicFindingsPage({ client, batchKey, pageSize: 8 });
  assert.deepEqual(page.rows.map((record) => record.sourceRef), [a, b].map((id) => `channel_updates:${id}`));
  assert.ok(calls[0].filters.some(([op, column, value]) => op === "eq" && column === "meta->ext->corpus_batch->>task_key" && value === batchKey));
  assert.deepEqual(calls.map((call) => call.table), ["world_contributor_research_v1", "channel_updates"]);
});

function finding(extra = {}) {
  return {
    id: "finding-1",
    created_at: "2026-10-23T10:00:00Z",
    kind: "observation",
    statement: "ממצא ציבורי מדויק",
    source: "wa_channel",
    source_ref: "channel_updates:source-1",
    contributor: "צבי",
    status: "approved",
    privacy_scope: "public",
    meta: { ext: { wa_channel_intake: { tree_matches: [{ type: "topic", key: "documented-topic" }] } } },
    ...extra,
  };
}

test("an exact public finding opens its authored Post unit only when the stored anchor is unambiguous", async () => {
  const dom = new JSDOM("");
  const previousDocument = globalThis.document;
  globalThis.document = dom.window.document;
  const sourceRef = "posts:6011#unit-source";
  const post = {
    id: 6011, slug: "sample-source", source: "source_document", title: "מקור",
    home_hidden: false, tags: [], date: "2026-10-23T10:00:00Z",
  };
  const unit = '<section id="unit-source" data-sod-unit="unit-source">מקור</section>';
  try {
    for (const [html, exact] of [[unit, true], [unit + unit, false], ['<p id="unit-source">מקור</p>', false]]) {
      const { client, calls } = clientFor({
        research_objects: { data: finding({ source_ref: sourceRef }) },
        posts: { data: { ...post, content: `<div data-sod-update-stack data-reading-timeline>${html}</div>` } },
      });
      const projected = await fetchWorldPublicFindingById("finding-1", { publicClient: () => client, cache: false });
      assert.equal(projected.sourceHref, "/post/sample-source" + (exact ? "?unit=unit-source#unit-source" : ""));
      assert.equal(projected.sourceLocatorMissing, !exact);
      assert.match(calls.find(call => call.table === "posts").select, /\bcontent\b/);
    }
  } finally {
    globalThis.document = previousDocument;
    dom.window.close();
  }
});

test("the Treasury admits only public verified findings with an active graph node and a unique authored Post unit", async () => {
  const dom = new JSDOM("");
  const previousDocument = globalThis.document;
  globalThis.document = dom.window.document;
  const active = "00000000-0000-4000-8000-000000000101";
  const inactive = "00000000-0000-4000-8000-000000000102";
  const row = (i, locator, extra = {}) => finding({
    id: `00000000-0000-4000-8000-00000000001${i}`, source_ref: `posts:6011#${locator}`, source: "post",
    promoted_node_id: active, engine_verified: true, meta: { ext: { presentation: { statement_role: "research_statement" } } },
    ...extra,
  });
  const unit = id => `<section id="${id}" data-sod-unit="${id}">מקור</section>`;
  try {
    const { client, calls } = clientFor({
      research_objects: { data: [
        row(1, "first"), row(2, "second"), row(3, "duplicate"), row(4, "hidden"),
        row(5, "first", { promoted_node_id: inactive }), row(6, "second", { status: "candidate" }),
        row(7, "first", { privacy_scope: "private" }), row(8, "second", { engine_verified: false }),
      ] },
      nodes: { data: [{ id: active }] },
      posts: { data: { id: 6011, slug: "sample-source", source: "source_document", title: "מקור",
        home_hidden: false, tags: [], date: "2026-10-23T10:00:00Z",
        content: `<div data-sod-update-stack data-reading-timeline>${unit("first")}${unit("second")}
          ${unit("duplicate")}${unit("duplicate")}<div hidden>${unit("hidden")}</div></div>`,
      } },
    });
    const page = await fetchWorldPublicFindingsPage({ client, pageSize: 8, verifiedPostUnitsOnly: true });
    assert.deepEqual(page.rows.map(item => item.sourceHref), ["first", "second"]
      .map(id => `/post/sample-source?unit=${id}#${id}`));
    assert.ok(page.rows.every(item => item.sourceRoutePrecision === "exact_post_unit"));
    assert.deepEqual(calls.map(call => call.table), ["research_objects", "nodes", "posts"]);
    assert.ok(calls[0].filters.some(filter => filter[0] === "like" && filter[1] === "source_ref"));
    assert.ok(calls[1].filters.some(filter => filter[0] === "eq" && filter[1] === "is_active" && filter[2] === true));
    assert.equal(page.coverage.partial, true);
  } finally {
    globalThis.document = previousDocument;
    dom.window.close();
  }
});

test("canonical Tzvi sources use the existing exact occurrence route without an external URL", async () => {
  const sourceId = "00000000-0000-4000-8000-000000000001";
  const { client, calls } = clientFor({
    research_objects: { data: finding({ source_ref: `channel_updates:${sourceId}` }), error: null },
    channel_updates: { data: { id: sourceId, channel: "torat-haremez", status: "live", contributor_id: "c66f0464-0928-490e-be9b-66d8a87e7fc8" }, error: null },
  });
  const row = await fetchWorldPublicFindingById("finding-1", { publicClient: () => client, cache: false });
  assert.ok(row.sourceHref.startsWith("/world?view=sources&source=tzvi-opoc&sourceRef=channel_updates%3A"));
  assert.ok(row.sourceHref.endsWith(`#source-occurrence-${sourceId}`));
  assert.match(calls.find(x => x.table === "channel_updates").select, /contributor_id/);
  assert.equal(row.documentedTreeConnected, false);
});

test("a name or finding credit never assigns another source to the Tzvi occurrence route", async () => {
  const sourceId = "00000000-0000-4000-8000-000000000002";
  for (const contributor_id of [null, "00000000-0000-4000-8000-000000000003"]) {
    const { client } = clientFor({
      research_objects: { data: finding({ contributor: "צבי (OPOC)", source_ref: `channel_updates:${sourceId}` }), error: null },
      channel_updates: { data: { id: sourceId, status: "live", contributor_id, link_url: "https://example.com/original" }, error: null },
    });
    const row = await fetchWorldPublicFindingById("finding-1", { publicClient: () => client, cache: false });
    assert.equal(row.sourceHref, "https://example.com/original");
  }
});

test("exact public finding reader uses one row and at most two bounded enrichments", async () => {
  const { client, calls } = clientFor({
    research_objects: { data: finding(), error: null },
    channel_updates: { data: { id: "source-1", channel: "tzvi", status: "live", link_url: "https://example.com/exact" }, error: null },
    topic_cards_public: { data: [{ id: "topic-1", slug: "documented-topic", title: "יעד מתועד", status: "approved", meter_score: 82 }], error: null },
  });
  const row = await fetchWorldPublicFindingById("finding-1", { publicClient: () => client, cache: false });
  assert.equal(row?.sourceId, "finding-1");
  assert.equal(row?.canonicalFindingHref, "/world?finding=finding-1#finding-finding-1");
  assert.equal(row?.sourceHref, "https://example.com/exact");
  assert.equal(row?.linkedTopicRating?.slug, "documented-topic");
  assert.equal(row?.linkedTopicRating?.connectionState, "candidate", "topic lookup is navigation, not evidence of a tree edge");
  assert.equal(row?.documentedTreeConnected, false);
  assert.equal(row?.linkedTopicRating?.href, "/topic/documented-topic", "candidate navigation remains available");
  assert.deepEqual(calls.map((call) => call.table), ["research_objects", "channel_updates", "topic_cards_public"]);
  assert.deepEqual(calls[0].filters, [
    ["eq", "id", "finding-1"],
    ["eq", "privacy_scope", "public"],
    // ZURIEL 12.11.2026: the exact public finding also opens a public candidate ("טרם אומת").
    ["in", "status", ["approved", "canonical", "candidate"]],
  ]);
  assert.equal(calls[2].limit, 24);
  assert.match(calls[2].filters.find(([kind]) => kind === "or")[1], /slug\.in\.\("documented-topic"\)/);
  assert.match(calls[0].select, /\bevidence\b/);
  assert.doesNotMatch(calls[0].select, /source_contributor_id/);
  assert.equal(calls.some((call) => /range/i.test(JSON.stringify(call))), false);
});

test("candidate and recorded attachment remain separately navigable in strength order; nonpublic topics stay out", async () => {
  const nodeId = "b84f4fbe-86aa-4c32-adbd-5a7dcf17450c";
  const record = finding({
    status: "canonical", value: 374, promoted_node_id: nodeId,
    meta: {
      governance: { tree_attachment: { mode: "existing_graph_identity_pointer", target_node_id: nodeId, target_node_type: "number" } },
      ext: { wa_channel_intake: { tree_matches: [
        { type: "topic", key: "strong-candidate", match: "number" },
        { type: "topic", key: "private-topic", match: "term" },
      ] } },
    },
  });
  const { client } = clientFor({
    research_objects: { data: record, error: null },
    channel_updates: { data: { id: "source-1", channel: "tzvi", status: "live" }, error: null },
    // Include a nonpublic topic in the fake response to exercise the public DTO boundary independently.
    topic_cards_public: { data: [
      { id: "private", slug: "private-topic", title: "לא לפרסום", status: "candidate", meter_score: 100 },
      { id: "strong", slug: "strong-candidate", title: "נושא מועמד", status: "approved", meter_score: 90 },
      { id: "attached", slug: "attached-topic", title: "נושא בהצמדה", status: "approved", meter_score: 30, node_id: nodeId },
    ], error: null },
  });
  const row = await fetchWorldPublicFindingById("finding-1", { publicClient: () => client, cache: false });
  assert.deepEqual(row.linkedTopicRatings.map((topic) => [topic.slug, topic.connectionState]), [
    ["strong-candidate", "candidate"],
    ["attached-topic", "documented_attachment"],
  ]);
  assert.equal(row.linkedTopicRating.slug, "strong-candidate", "existing strongest-first ordering stays intact");
  assert.deepEqual(row.linkedTopicRatings.map((topic) => topic.href), ["/topic/strong-candidate", "/topic/attached-topic"]);
  assert.ok(!JSON.stringify(row.linkedTopicRatings).includes("private-topic"));
});
test("reader fails closed for person-only, old-chat and Or Geula material", async () => {
  for (const [row, source] of [
    [finding({ meta: { ext: { personal_scope: { scope: "person_only" } } } }), { id: "source-1", channel: "tzvi", status: "live" }],
    [finding({ source: "openweb_legacy", source_ref: "openweb_message:1" }), null],
    [finding(), { id: "source-1", channel: "or-geula", status: "live" }],
  ]) {
    const { client } = clientFor({
      research_objects: { data: row, error: null },
      channel_updates: { data: source, error: null },
    });
    assert.equal(await fetchWorldPublicFindingById("finding-1", { publicClient: () => client, cache: false }), null);
  }
});

test("reader performs no fuzzy fallback and a rejected cached read can retry", async () => {
  let attempts = 0;
  const publicClient = () => ({
    from(table) {
      assert.equal(table, "research_objects");
      const builder = {
        select() { return builder; }, eq() { return builder; }, in() { return builder; },
        maybeSingle() {
          attempts += 1;
          return attempts === 1
            ? Promise.resolve({ data: null, error: new Error("temporary") })
            : Promise.resolve({ data: null, error: null });
        },
      };
      return builder;
    },
  });
  await assert.rejects(fetchWorldPublicFindingById("missing-exact", { publicClient, cache: true }), /temporary/);
  assert.equal(await fetchWorldPublicFindingById("missing-exact", { publicClient, cache: true }), null);
  assert.equal(attempts, 2);
});

test("legacy atomic verification needs an exact public graph assertion and stays separate from publication", async () => {
  const id = "00000000-0000-4000-8000-000000000121";
  const source = "00000000-0000-4000-8000-000000000122";
  const ref = "channel_updates:" + source;
  const word = "צהלה ושמחה";
  const row = finding({ id, source_ref: ref, kind: "fact", terms: [word], value: 489,
    engine_verified: true, engine_detail: { [word]: { רגיל: 489 } }, meta: { governance: { published: false } } });
  const channel = { id: source, channel: "torat-haremez", status: "live",
    contributor_id: "c66f0464-0928-490e-be9b-66d8a87e7fc8", text: "צהלה ושמחה = 489" };
  const link = { number: { type: "number", label: "489", is_active: true },
    expression: { label: word, type: "entity", is_active: true, identity_key: "gw:word" },
    metadata: { method_key: "רגיל" } };

  for (const [edges, expected] of [[[link], true], [[link, link], false],
    [[{ ...link, metadata: { method_key: "מילוי" } }], false]]) {
    const { client, calls } = clientFor({ research_objects: { data: row }, channel_updates: { data: channel }, edges: { data: edges } });
    const result = await fetchWorldPublicFindingById(id, { publicClient: () => client, cache: false });
    assert.equal(result.publicationRecorded, false);
    assert.equal(Boolean(result.recordedCalculation), expected);
    if (expected) assert.deepEqual(result.recordedCalculation, { expression: word, method: "רגיל", value: 489, attachment: true });
    const read = calls.find((call) => call.table === "edges");
    assert.equal(read.limit, 2);
    assert.deepEqual(read.filters.find(([op]) => op === "contains")[2].source_occurrences, [{
      source_ref: ref, assertions: [{ research_object_id: id, finding_source_ref: ref }],
    }]);
  }
});
