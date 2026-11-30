import test from "node:test";
import assert from "node:assert/strict";
import { documentedClaimPartition } from "../src/lib/research/worldFindingClusters.js";
import { zviMediaCards } from "../src/lib/research/zviMediaDuplicateProjection2029.js";
import { recordedFindingCalculation, sourceContainsFindingExpression, relatedFindingWording,
  readZviFindingNumberLink } from "../src/lib/research/zviFindingEvidence.js";
import evidence from "../src/lib/research/zviMediaDuplicateEvidence2029.json" with { type: "json" };
import { buildWriterIndex, createTzviAutomationPolicy, exactChannelSourceId, requiresManualTzviResearch,
  TZVI_MANUAL_RESEARCH_CONTRIBUTOR_ID as tzvi } from "../supabase/functions/_shared/waWriterIdentity.js";

test("same value, different statement, role, method or scoped verification remain distinct", () => {
  const row = { statement: "אור = 207", kind: "equality", value: 207, status: "approved", privacy_scope: "public",
    engine_detail: { claimed_method: "רגיל", verification_state: "match" } };
  const key = documentedClaimPartition(row);
  assert.equal(key, documentedClaimPartition({ ...row, statement: "אור=207", source_ref: "different-source" }));
  assert.notEqual(key, documentedClaimPartition({ ...row, statement: "רז = 207" }));
  assert.notEqual(key, documentedClaimPartition({ ...row, meta: { ext: { presentation: { statement_role: "research_analysis" } } } }));
  assert.notEqual(key, documentedClaimPartition({ ...row, engine_detail: { claimed_method: "מילוי", verification_state: "match" } }));
  assert.notEqual(key, documentedClaimPartition({ ...row, engine_detail: { claimed_method: "רגיל", verification_state: "mismatch" } }));
  assert.equal(documentedClaimPartition({ ...row, engine_detail: {} }), null);
});

test("52 public appearances project to 24 proven images, with path and public URL checks", () => {
  const url = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/";
  const items = evidence.flatMap(([, sources]) => sources.map(([id, path]) => ({ type: "sources", sourceRef: `channel_updates:${id}`, mediaUrl: `${url}${path}` })));
  assert.equal(items.length, 52);
  assert.equal(zviMediaCards(items).length, 24);
  assert.equal(zviMediaCards(items).flatMap(group => group.items).length, 52);
  const replacement = { ...items[0], mediaUrl: `${url}replacement.jpg` };
  assert.equal(zviMediaCards([replacement, ...items.slice(1)]).length, 25);
  assert.equal(zviMediaCards([{ ...replacement, mediaUrl: replacement.mediaUrl.replace("/public/", "/sign/") }]).length, 0);
});

test("stable identity or unresolved alias can hold automatic research, without attributing another writer", () => {
  const index = buildWriterIndex([{ id: tzvi, display_name: "צבי (OPOC)", wa_names: ["צבי"] }]);
  assert.equal(requiresManualTzviResearch(tzvi, "כינוי אחר", index), true);
  assert.equal(requiresManualTzviResearch(null, "צבי", index), true);
  assert.equal(requiresManualTzviResearch("another-writer", "צבי", index), false);
});

test("the source-expression check applies independently of stored calculation and graph identity", async () => {
  const calc = recordedFindingCalculation({ value: 620, engine_verified: true,
    engine_detail: { claimed_expression: "עשרים אמה", claimed_method: "רגיל", engine_result: 620, verification_state: "match" } });
  assert.equal(calc.value, 620);
  assert.equal(sourceContainsFindingExpression("ראו «עֶשְׂרִים  אמה» בהודעה", calc.expression), true);
  assert.equal(sourceContainsFindingExpression("בעשרים אמהות", calc.expression), false);
  let queries = 0;
  const node = { id: "canonical-number", type: "number", label: "620" };
  let rows = [node];
  const request = { select: () => request, eq: () => request, limit: () => ({ data: rows }) };
  const client = { from(table) { assert.equal(table, "nodes"); queries += 1; return request; } };
  const finding = { value: 620, href: "/number/620", zviCluster: "zvi", recordedCalculation: calc };
  assert.equal(await readZviFindingNumberLink(client, finding), null);
  assert.equal(queries, 0);
  assert.equal((await readZviFindingNumberLink(client, { ...finding, expressionInSource: true })).basis, "verified_calculation");
  assert.equal((await readZviFindingNumberLink(client, { ...finding, documentedTreeAttachment: { targetNodeId: node.id } })).basis, "documented_attachment");
  assert.equal(await readZviFindingNumberLink(client, { ...finding, documentedTreeAttachment: { targetNodeId: "other" } }), null);
  rows = [node, { ...node, id: "duplicate-number" }];
  assert.equal(await readZviFindingNumberLink(client, { ...finding, expressionInSource: true }), null);
});

test("near wording is a review lead only and does not replace claim identity", () => {
  const first = { id: "1", statement: "הביטוי הכנסת ספר תורה מופיע בגימטריה רגילה בהודעת המקור", kind: "fact", value: 1486 };
  const second = { ...first, id: "2", statement: "הביטוי הכנסת ספר תורה מופיע בגימטריא רגילה בהודעת המקור" };
  assert.equal(relatedFindingWording(first, second), true);
  assert.equal(relatedFindingWording(first, { ...second, value: 1487 }), false);
  assert.equal(relatedFindingWording(first, { ...second, kind: "hypothesis" }), false);
  assert.notEqual(documentedClaimPartition(first), documentedClaimPartition(second));
});

test("automated processing holds a matched legacy number and an unresolved lookup without writing attribution", () => {
  const hold = createTzviAutomationPolicy({ id: tzvi, display_name: "צבי" }, ["0500000000"]);
  assert.equal(hold({ credit: "972500000000@c.us" }), true);
  assert.equal(hold({ credit: "צבי" }), true);
  assert.equal(hold({ credit: "investigation 972500000000 plan" }), false);
  assert.equal(hold({ contributor_id: "other", credit: "צבי" }), false);
  const unavailable = createTzviAutomationPolicy(null);
  assert.equal(unavailable({ credit: "unresolved" }), true);
  assert.equal(unavailable({ credit: "unresolved" }, { failClosed: false }), false);
  assert.equal(unavailable({ contributor_id: tzvi }), true);
  assert.equal(exactChannelSourceId(`channel_updates:${tzvi}#exact-locus`), tzvi);
  assert.equal(exactChannelSourceId(`channel_updates:${tzvi}:extra`), null);
});
