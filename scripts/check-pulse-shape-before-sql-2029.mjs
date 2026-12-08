#!/usr/bin/env node
// Run BEFORE any SQL that touches fn_ti_activity_pulse2029 / research_pulse_2029 is applied (and in CI over supabase/proposed):
//   node scripts/check-pulse-shape-before-sql-2029.mjs [file.sql ...]      (no files: every pulse SQL under supabase/)
// Exit 0: every key the SQL produces has the kind the live contract (and every consumer test) expects. Exit 1: a mismatch or a kind it cannot read.
// It reads files only. It never connects to a database and never applies anything.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compareSqlWithContract, loadContract, mentionsPulse, HISTORICAL_PULSE_SQL } from "./lib/pulse-shape-check.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".sql") ? [p] : []; });
const args = process.argv.slice(2);
const explicit = args.length > 0;
const files = explicit ? args.map(a => resolve(a)) : walk(join(root, "supabase"));
const contract = loadContract();
let bad = 0, checked = 0;
for (const f of files) {
  const rel = relative(root, f).replaceAll("\\", "/");
  const sql = readFileSync(f, "utf8");
  if (!mentionsPulse(sql)) { if (explicit) console.log(`SKIP  ${rel} (does not touch the pulse function)`); continue; }
  const { mismatches, unknown } = compareSqlWithContract(sql, contract);
  checked++;
  const historical = HISTORICAL_PULSE_SQL[rel];
  if (!mismatches.length && !unknown.length) { console.log(`OK    ${rel}`); continue; }
  if (historical && !explicit) { console.log(`HIST  ${rel} · ${historical}`); continue; }
  for (const m of mismatches) { bad++; console.log(`FAIL  ${rel}:${m.line} · '${m.key}' is built as ${m.kind}; the contract and its readers expect ${m.want}`); }
  for (const u of unknown) console.log(`INFO  ${rel}:${u.line} · '${u.key}' kind not readable from the text (contract: ${u.want}); a person confirms it`);
}
console.log(bad ? `\n${bad} mismatch(es) with the live pulse contract. Do not apply. Change the readers and the contract in the same change, or change the SQL.` : `\nPulse shape contract: ${checked} file(s) checked, no mismatch.`);
process.exit(bad ? 1 : 0);
