import test from "node:test";
import assert from "node:assert/strict";
import { documentedClaimPartition } from "../src/lib/research/worldFindingClusters.js";
import { zviMediaCards } from "../src/lib/research/zviMediaDuplicateProjection2029.js";
import evidence from "../src/lib/research/zviMediaDuplicateEvidence2029.json" with { type: "json" };
import { buildWriterIndex, requiresManualTzviResearch, TZVI_MANUAL_RESEARCH_CONTRIBUTOR_ID as tzvi } from "../supabase/functions/_shared/waWriterIdentity.js";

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
