import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nameReadingViolations } from "../supabase/functions/_shared/nameReading.js";

const src = readFileSync(new URL("../supabase/functions/ai-analyze/index.ts", import.meta.url), "utf8");

test("the guard trace keeps violation keys, stop reason and output size only", () => {
  const block = src.slice(src.indexOf("const guardAttempt = "), src.indexOf("const callSelectedModel = nameReq"));
  assert.match(block, /v: v\.filter\(\(k\) => \/\^\[a-z_\]\{1,24\}\$\/\.test\(k\)\)\.slice\(0, 8\)/, "keys pass a closed-vocabulary filter");
  assert.match(block, /out: Number\.isFinite\(res\?\.usage\?\.output_tokens\)/);
  assert.doesNotMatch(block.slice(0, block.indexOf("const callNameGuarded")), /\.text|prompt|subject|expression|detail/, "no model text, name or detail enters the attempt record");
  assert.match(src, /\.\.\.\(\(out as any\)\.guard \? \{ guard_attempts: \(out as any\)\.guard \} : \{\}\)/, "recorded in the existing span resources");
});

test("every key the guard can emit fits the trace vocabulary", () => {
  const samples = ["מוות", "בריאות", "ילדים", "כסף", "בשנת", "נישואין", "12345", 'ציטוט "לא ידוע"', ""];
  for (const t of samples) {
    for (const k of nameReadingViolations(t, { allowedQuotes: [], permittedNumbers: new Set(), labels: ["אופי"] })) {
      assert.match(k, /^[a-z_]{1,24}$/, k);
    }
  }
});

test("the retry does not weaken the guard: quota is settled only by a valid reading", () => {
  assert.match(src, /name_reading_finish_v1", \{ \.\.\.nameHold, p_valid: true \}/);
  assert.match(src, /if \(nameHold\) await traceRpc\("name_reading_finish_v1", \{ \.\.\.nameHold, p_valid: false \}\)/);
});
