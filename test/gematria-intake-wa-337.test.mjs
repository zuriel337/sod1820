import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { localPgBin, startLocalPg } from "./helpers/els-matrix-reading-durable-jobs-local-pg.mjs";
import { BUNDLE, bundleGematriaIntake } from "../scripts/package-gematria-intake.mjs";
import * as source from "../supabase/functions/_shared/gematriaIntake.source.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const ingest = read("supabase/functions/wa-channel-ingest/index.ts");

test("the server reads claims with the site's own extractor: the packaged file is exactly what the source builds", async () => {
  assert.ok(read(BUNDLE) === await bundleGematriaIntake(), "the source changed: run node scripts/package-gematria-intake.mjs");
  const packed = await import("../" + BUNDLE);
  for (const text of ["התגלות = 1237 במסתתר", "*תיקון כל התיקונים* = 1237", "בוקר טוב לכולם", "787 גדול"]) assert.deepEqual(packed.intakeClaims(text), source.intakeClaims(text));
});

test("a gematria is admitted only after the sender was proven, and never from a reply path that was refused", () => {
  const calls = [...ingest.matchAll(/await admitGematria\(/g)].map((m) => m.index);
  assert.equal(calls.length, 2);
  const proof = ingest.indexOf('"record_channel_update_group_proof_v1"'), media = ingest.lastIndexOf("await waProveAndPublishGroupMedia(");
  assert.ok(proof > 0 && proof < calls[0] && media > 0 && media < calls[1]);
  assert.match(ingest.slice(calls[0] - 260, calls[0]), /pr\.data\?\.ok !== true[\s\S]*else if \(!groupReply\) $/);
});

test("a message without a claim makes no call, and a failed call is reported, not thrown", async () => {
  let n = 0;
  assert.deepEqual(await source.admitMessage(() => { n += 1; }, "x", "בוקר טוב"), { ok: true, claims: [] });
  assert.equal(n, 0);
  const failed = await source.admitMessage(async () => ({ error: { message: "down" } }), "x", "התגלות = 1237 במסתתר");
  assert.deepEqual(failed, { ok: false, reason: "down" });
});

// The real promotion file, against the live rule guard. The three law rows are stand-ins with the live ids, versions and owners, so only the fingerprints of their text are swapped.
const bin = localPgBin();
test("the three law additions pass the live rule guard, keep the former text, refuse a second run and can be undone", { skip: !bin, timeout: 60000 }, async () => {
  const DIR = "docs/reviews/gematria-intake-method-337-20261224/";
  let laws = read(DIR + "00-laws.PROPOSAL.sql");
  const undo = read(DIR + "00-laws-rollback.sql");
  const rows = [...laws.matchAll(/\('([a-z_0-9]+)', (\d+), '([0-9a-f-]{36})'::uuid, '([0-9a-f]{32})'/g)].map((m) => ({ rule: m[1], v: Number(m[2]), id: m[3], live: m[4], text: `former text of ${m[1]}` }));
  assert.equal(rows.length, 3);
  for (const r of rows) laws = laws.replace(r.live, createHash("md5").update(r.text).digest("hex"));
  const pg = startLocalPg(bin);
  try {
    const db = await pg.connect(), val = async (sql) => (await db.query(sql))[0]?.[0];
    const base = read("tests/sql/traffic-v12-story-20261124/live_rule_v11_20261124.sql").match(/create table public\.nodes[\s\S]*?create table public\.project_codex[^\n]*/)[0];
    await db.query(base);
    const meta = (owner) => JSON.stringify({ owner_routing: { canonical_owner: owner, resolution: "RESOLVED" }, compaction_v1: { canonical_owner: owner }, g3_disposition_v1: { classification: "KEEP" } });
    await db.query("insert into public.project_codex(slug) values ('gematria_engine')");
    await db.query(`insert into public.nodes(type,label,description,metadata,rule_id,rule_version) values ('rule','p','p','${meta("research_intake_foundation_contract_law")}','research_intake_foundation_contract_law',14)`);
    for (const r of rows) await db.query(`insert into public.nodes(id,type,label,description,metadata,rule_id,rule_version,supersedes_version) values ('${r.id}','rule','${r.rule}','${r.text}','${meta(r.rule === "gematria_auto_registry_law" ? "project_codex.gematria_engine" : "research_intake_foundation_contract_law")}','${r.rule}',${r.v},${r.v > 1 ? r.v - 1 : "null"})`);
    await db.query(read("tests/sql/traffic-v12-story-20261124/live_rule_guard_20261124.sql"));
    assert.equal(await val("select md5(pg_get_functiondef('public.fn_rule_compaction_integrity_guard_v1()'::regprocedure))"), "90b5917b1412be02f66d1f805241018c");
    await db.query(laws);
    for (const r of rows) {
      assert.equal(await val(`select rule_version::text from public.nodes where rule_id='${r.rule}' and is_active`), String(r.v + 1));
      assert.equal(await val(`select (starts_with(description, '${r.text}') and length(description) > ${r.text.length + 100})::text from public.nodes where rule_id='${r.rule}' and is_active`), "true");
      assert.equal(await val(`select description from public.nodes where id='${r.id}'`), r.text);
    }
    await assert.rejects(db.query(laws), /drift/);
    await db.query("rollback");
    await db.query(undo);
    for (const r of rows) assert.equal(await val(`select description from public.nodes where rule_id='${r.rule}' and is_active and rule_version=${r.v + 2}`), r.text);
  } finally { pg.stop(); }
});
