#!/usr/bin/env node
// The 13 canonical scenarios of the G4 gate (docs/2029-implementation-dependency-plan-v1.md#g4-golden-set), each with the existing tests that prove its parts.
//   node scripts/g4-acceptance.mjs [local,isolated,browser]   runs them and prints one table. Without local PostgreSQL an "isolated" proof counts as not checked, never as passed.
// "live" is never run from here: it is checked by the guest check and by the owner's own account.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const set = JSON.parse(readFileSync(new URL("../test/g4/golden-set.json", import.meta.url), "utf8")), wanted = (process.argv[2] || "local,isolated").split(",");
export const pattern = title => new RegExp(`^${title.split(/\$\{[^}]*\}/).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);
const files = new Map();
const root = process.getuid?.() === 0 ? ["unshare", "-U", "--map-user=1000", "--map-group=1000"] : [];
function run(file, where) {
  if (!files.has(file)) {
    const script = file.startsWith("scripts/"), [program, ...args] = [...(where === "isolated" ? root : []), process.execPath, ...(script ? [] : ["--test", "--test-reporter=tap"]), file];
    const answer = spawnSync(program, args, { encoding: "utf8", maxBuffer: 1 << 28, timeout: 900000 });
    files.set(file, { status: answer.status, lines: [...answer.stdout.matchAll(/^\s*(not ok|ok) \d+ - (.*?)( # (?:SKIP|TODO).*)?$/gm)].map(([, state, name, skip]) => ({ state: skip ? "skipped" : state === "ok" ? "passed" : "failed", name: name.replace(/\\([\\#])/g, "$1") })) });
  }
  return files.get(file);
}
export function judge({ status, lines }, title) {
  if (!title) return status === 0 ? "passed" : "failed";
  const found = lines.filter(line => pattern(title).test(line.name));
  return !found.length ? "missing" : found.some(line => line.state === "failed") ? "failed" : found.some(line => line.state === "skipped") ? "skipped" : "passed";
}
if (process.argv[1] === import.meta.filename) {
  for (const { id, name, proofs } of set) {
    console.log(`\n${id}. ${name}`);
    for (const { where, file, title } of proofs) {
      const state = wanted.includes(where) ? judge(run(file, where), title) : "not run"; if (["failed", "missing", "skipped"].includes(state)) process.exitCode = 1;
      console.log(`   ${state.padEnd(8)} ${where.padEnd(9)} ${file}${title ? ` · ${title}` : ""}`);
    }
  }
}
