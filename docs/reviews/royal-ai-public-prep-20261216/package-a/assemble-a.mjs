// Package A (name-reading restoration), release PREPARATION only. Same method as
// docs/reviews/name-reading-20261204/settlement-337/assemble.mjs, with the pin of the canonical build refreshed to
// current main (the original pin predates commit 8b42dcbd8). The original file is not edited (other owner).
// Inputs: canonical package-ai-analyze output of main, then a fresh authorized readback of the live ai-analyze.
// Output: the Edge candidate (3-way merge: base = v92 bundle, ours = main build, theirs = live readback).
// No network, no keys, no deployment. Usage: node assemble-a.mjs <built index.ts> <live readback index.ts> <out>
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const old = fileURLToPath(new URL("../../name-reading-20261204/backup/ai-analyze-v92.bundle.index.ts", import.meta.url));
const [built, current, out] = process.argv.slice(2);
const sha = b => createHash("sha256").update(b).digest("hex");
const pin = (file, hash) => assert.equal(sha(readFileSync(file)), hash, file);
pin(old, "9ad6ff905912ec6c3148bc9ff8269b69bac5a5f4c74f66eebe20e298d569687b");      // v92 bundle (merge base)
pin(current, "7353b3e42cbdc71f006a55eeb83fc2ccc3c5133d2195f8e4ffc4a864e2b20fa0"); // live v96 readback (content of v95)
pin(built, "d3911b206b5d24bbefe4b9e04f118ebaa0f1c161497e49fcce2dffe1fa15de05");   // package-ai-analyze of main b9a90ea0c
const join = (a, b, c) => execFileSync("git", ["merge-file", "-p", "--", a, b, c], { maxBuffer: 2 ** 22 });
const candidate = join(built, old, current);
assert.equal(sha(candidate), "d4ba1f32a753285816c3a86cdbf768ba97baeef40fff0fc0ed637418cbea1b26");
writeFileSync(out, candidate, { mode: 0o600, flag: "wx" });
assert.deepEqual(join(out, current, old), readFileSync(built)); // removing the live v95 deltas restores the canonical main build
console.log(sha(candidate));
