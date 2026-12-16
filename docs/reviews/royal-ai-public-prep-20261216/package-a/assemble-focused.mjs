// Package A, FOCUSED Edge candidate. Release PREPARATION only: no network, no keys, no deployment.
// The focused candidate = the live v96 bundle + the hunks of the full candidate (d4ba1f32, see assemble-a.mjs) that restore the
// name-reading contract, minus the 4 hunks of the ELS matrix-reading feature (supabase/functions/_shared/elsChanceModel.js and the
// placeSeeds/seeds parameter of buildReadingPrompt). Everything else that remains is bundler-output noise of the same build:
// identifier renames (text -> text2, W -> W2, MAX_* -> MAX_*2) and constants equal to the literals they replace.
// Usage: node assemble-focused.mjs <out>   (inputs are the pinned files in this folder; the output must equal the committed candidate)
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdtempSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const here = p => fileURLToPath(new URL(p, import.meta.url));
const sha = b => createHash("sha256").update(b).digest("hex");
const [out] = process.argv.slice(2);
const live = here("./rollback/ai-analyze.v96-live.index.ts");
assert.equal(sha(readFileSync(live)), "7353b3e42cbdc71f006a55eeb83fc2ccc3c5133d2195f8e4ffc4a864e2b20fa0"); // live v96
const dir = mkdtempSync(join(tmpdir(), "focused-"));
const work = join(dir, "index.ts");
copyFileSync(live, work);
execFileSync("patch", ["-s", work, here("./focused-from-live.patch")]);
const result = readFileSync(work);
assert.equal(sha(result), "d235492a59902f829d7f5698ddb094e94d593d3171f93285520269415efcb676");
assert.equal(sha(readFileSync(here("./candidate-ai-analyze-focused.index.ts"))), sha(result));
if (out) writeFileSync(out, result, { mode: 0o600, flag: "wx" });
console.log(sha(result), result.length, "bytes");
