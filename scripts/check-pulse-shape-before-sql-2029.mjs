#!/usr/bin/env node
// Run BEFORE any SQL that touches fn_ti_activity_pulse2029 / research_pulse_2029 is applied:
//   node scripts/check-pulse-shape-before-sql-2029.mjs --live <live-answer.json> <file.sql ...>
//   node scripts/check-pulse-shape-before-sql-2029.mjs                 (static scan of every pulse SQL under supabase/; reports STATIC_ONLY)
// Exit codes: 0 = PASS (checked and consistent), 1 = FAIL (a kind differs), 2 = UNVERIFIED (it could not tell). Success is never reported for a shape that
// cannot be verified: an unreadable list/object key, a file that mentions the pulse but builds none of its keys, a live key the contract does not know, or
// (for a file named on the command line) no live answer to compare the contract with.
// Read-only: it reads files; it never connects to a database and never applies anything.
// The live answer: run `select public.fn_ti_activity_pulse2029(168)` (read-only) and save the single JSON value to a file.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { verdictForSql, compareContractWithLive, loadContract, mentionsPulse, HISTORICAL_PULSE_SQL, REVIEWED_UNVERIFIABLE } from "./lib/pulse-shape-check.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".sql") ? [p] : []; });
const argv = process.argv.slice(2);
const li = argv.indexOf("--live");
const livePath = li >= 0 ? argv[li + 1] : null;
const args = li < 0 ? argv : argv.filter((a, i) => i !== li && i !== li + 1);
const explicit = args.length > 0;
const files = explicit ? args.map(a => resolve(a)) : walk(join(root, "supabase"));
const contract = loadContract();
const worst = { n: 0 };
const bump = n => { worst.n = Math.max(worst.n, n); };

if (livePath) {
  const r = compareContractWithLive(JSON.parse(readFileSync(resolve(livePath), "utf8").replace(/^﻿/, "")), contract);
  console.log(`LIVE  ${r.verdict}${r.fail.length ? " · " + r.fail.join("; ") : ""}${r.unknown.length ? " · not in the contract: " + r.unknown.join("; ") : ""}`);
  bump(r.verdict === "FAIL" ? 1 : r.verdict === "UNVERIFIED" ? 2 : 0);
} else if (explicit) { console.log("LIVE  UNVERIFIED · no --live answer: the contract was not compared with the live function, so a success cannot be reported"); bump(2); }

let checked = 0;
for (const f of files) {
  const rel = relative(root, f).replaceAll("\\", "/");
  const sql = readFileSync(f, "utf8");
  if (!mentionsPulse(sql)) { if (explicit) console.log(`SKIP  ${rel} (does not touch the pulse function)`); continue; }
  checked++;
  const hist = HISTORICAL_PULSE_SQL[rel];
  if (hist && !explicit) { console.log(`HIST  ${rel} · ${hist}`); continue; }
  const v = verdictForSql(sql, contract, { reviewed: explicit ? null : REVIEWED_UNVERIFIABLE[rel] || null });
  const rev = !explicit && REVIEWED_UNVERIFIABLE[rel];
  if (v.verdict === "PASS") { console.log(`${rev ? "REVIEWED" : "PASS"}  ${rel} (${v.keysSeen} contract key(s) read${rev ? "; " + rev.reason : ""})`); continue; }
  for (const m of v.mismatches) console.log(`FAIL  ${rel}:${m.line} · '${m.key}' is built as ${m.kind}; the contract and its readers expect ${m.want}`);
  for (const u of v.unknown) console.log(`UNVERIFIED  ${rel}:${u.line} · '${u.key}' (contract: ${u.want}) is built by an expression whose kind cannot be read; a person reads it and records it in REVIEWED_UNVERIFIABLE`);
  if (v.verdict === "UNVERIFIED" && !v.unknown.length) console.log(`UNVERIFIED  ${rel} · ${v.why}`);
  bump(v.verdict === "FAIL" ? 1 : 2);
}
const label = worst.n === 0 ? (explicit ? "PASS" : "STATIC_ONLY (no live answer compared; not a pre-apply approval)") : worst.n === 1 ? "FAIL" : "UNVERIFIED";
console.log(`\nPulse shape contract: ${label} · ${checked} file(s) read.${worst.n ? " Do not apply." : ""}`);
process.exit(worst.n);
