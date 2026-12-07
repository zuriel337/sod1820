// Isolated audit adapter: the portable review and PostgreSQL share the occurrence proof.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { buildCipherReport, canonicalCorpusDigest, corpusId, diagnoseSecondary } from "../../server/elsCensusMath.js";

function pg(container, query) {
  const result = spawnSync("docker", ["exec", "-i", container, "psql", "-XAt", "-v", "ON_ERROR_STOP=1", "-U", "postgres"], {
    input: query, encoding: "utf8", maxBuffer: 32 * 1024 * 1024,
  });
  if (result.status !== 0) throw new Error(`שאילתת האימות נכשלה: ${result.stderr || result.error}`);
  return JSON.parse(result.stdout);
}

function replayChecks(rows, anchors, secondary, container) {
  const claims = [];
  const put = (id, key, scope, term, hit) => claims.push({ id, key, scope, term, skip: hit.skip, dir: hit.dir, start: hit.start });
  for (const row of rows) {
    const anchor = anchors.get(row.id);
    if (anchor.hit || anchor.replayCandidate) put(row.id, "axis", row.scope, row.search_term, anchor.hit || anchor.replayCandidate);
    for (const [index, hit] of secondary.get(row.id).entries())
      if (!hit.state && hit.skip !== 1 && corpusId[row.scope]) put(row.id, String(index), row.scope, hit.term, hit);
  }
  // UTF-8 carried as hex, so no snapshot string is interpreted as SQL.
  const payload = Buffer.from(JSON.stringify(claims)).toString("hex");
  const answers = pg(container, `
    select coalesce(jsonb_agg(jsonb_build_array(c.id,c.key,r.ok)),'[]')
    from jsonb_to_recordset(convert_from(decode('${payload}','hex'),'UTF8')::jsonb)
      as c(id text,key text,scope text,term text,skip int,dir int,start int)
    cross join lateral els_verify_batch_core_v1(c.scope,c.term,array[c.skip],array[c.dir],array[c.start]) r;
  `);
  if (answers.length !== claims.length) throw new Error("מספר תשובות המאמת שונה ממספר הטענות");
  return new Map(answers.map(([id, key, ok]) => [`${id}/${key}`, ok]));
}

const [folder, container, output] = process.argv.slice(2);
if (!folder || !container || !output) throw new Error("שימוש: node tools/els/census.mjs SNAPSHOT_DIR POSTGRES_CONTAINER REPORT_JSON");
const input = readdirSync(folder).filter(path => /^rows-\d+\.json$/.test(path)).sort();
const rows = input.flatMap(path => JSON.parse(readFileSync(join(folder, path), "utf8")));
if (!rows.length || rows.length !== new Set(rows.map(row => row.id)).size) throw new Error("צילום הרשומות ריק או מכיל מזהים חוזרים");
const actual = pg(container, `select jsonb_build_object(
  'torah',(select md5(string_agg(ch,'' order by idx)) from torah_stream),
  'tanakh',(select md5(string_agg(ch,'' order by idx)) from tanakh_stream),
  'torah_id',fn_els_corpus_id('torah'),'tanakh_id',fn_els_corpus_id('tanakh'));`);
for (const scope of Object.keys(canonicalCorpusDigest)) {
  if (actual[scope] !== canonicalCorpusDigest[scope] || actual[`${scope}_id`] !== corpusId[scope])
    throw new Error(`גרסת הקורפוס אינה תואמת: ${scope}`);
}
const result = buildCipherReport(rows, (rows, anchors, secondary) => replayChecks(rows, anchors, secondary, container));
const byId = new Map(rows.map(row => [row.id, row]));
const mismatches = result.results.flatMap(row => row.findings.filter(finding => finding.state === "mismatch")
  .map(finding => ({ id: row.id, term: finding.term, key: finding.key, ...diagnoseSecondary(byId.get(row.id), finding) })));
writeFileSync(output, JSON.stringify({ measured_at: new Date().toISOString(), corpus: actual, rows, ...result, mismatches }, null, 2), { mode: 0o600 });
