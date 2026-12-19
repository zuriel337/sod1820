import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

// ai-analyze v101 candidate (task 337, 19.12.2026): v100 (the live Supabase version 99, sha e1e37bbe…) plus exactly the caps and the quote-clarification
// prompt text. Nothing here deploys anything; it proves what the candidate is, byte for byte, before the owner is asked to approve it.
const dir = "../docs/reviews/";
const read = rel => readFileSync(new URL(dir + rel, import.meta.url), "utf8");
const v100 = read("name-reading-guard-fix-337-20261219/candidate-ai-analyze-v100.index.ts");
const v101 = read("ai-analyze-v101-recommendation-337-20261219/candidate-ai-analyze-v101.index.ts");
const sha = s => createHash("sha256").update(s, "utf8").digest("hex");
const esc = t => [...t].map(c => c.charCodeAt(0) < 128 ? c : "\\u" + c.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")).join("");

test("v100 is the exact bundle that is live (Supabase version 99, verified against the deployed source)", () => {
  assert.equal(sha(v100), "e1e37bbeab7c948ecaefb62ab4b909241b0cb853e9630e3c154e132235450531");
});

test("v101 is v100 plus exactly four replacements (reproduced here, byte for byte)", () => {
  let out = v100;
  const swap = (from, to, times = 1) => { assert.equal(out.split(from).length - 1, times, from.slice(0, 50)); out = out.split(from).join(to); };
  const quote = "בציטוט מדויק, ואל תמציא ביטויים.";
  swap(esc(quote), esc(quote + " ציטוט הוא ביטוי שלם כלשונו מהרשימה: אל תקצר ביטוי, אל תחלק אותו, ואל תשים מרכאות סביב מילה או ביטוי שאינם ברשימה."), 2);
  swap(esc("בציטוט מדויק מהרשימה בלבד, "), esc("בציטוט מדויק מהרשימה בלבד (ביטוי שלם כלשונו, בלי לקצר ובלי מרכאות סביב מילים אחרות), "));
  swap('maxTokens = wantLong ? 3200 : isCollection ? 650 : kind === "name_destiny" ? 800 : kind === "name_domain" ? 700 : 400',
    'maxTokens = wantLong ? tier === "anon" ? 1200 : 3200 : isCollection ? 650 : kind === "name_destiny" ? 800 : kind === "name_domain" ? 700 : kind === "number" ? 1200 : 400');
  swap(': wantLong ? "' + esc("כתוב ניתוח מלא ומעמיק"),
    ': wantLong && tier === "anon" ? "' + esc("כתוב ניתוח מעמיק אך תמציתי — עד כ־450 מילים, ובלי להיעצר באמצע משפט.") + '" : wantLong ? "' + esc("כתוב ניתוח מלא ומעמיק"));
  assert.equal(out, v101);
  assert.equal(sha(v101), "024515f7dfd8c89e0aaa601fdf73158068b13b7973c7dea180981315e2d17fa0");
});

test("the output caps: 1,200 for the number page and for a guest in long mode, 3,200 for a registered long reading, name readings untouched", () => {
  const line = v101.split("\n").find(l => l.includes("maxTokens = wantLong"));
  const expr = line.match(/maxTokens = (wantLong \?[^,]+?: 400)(?=,|;|\s*$)/)[1];
  const cap = (wantLong, tier, isCollection, kind) => new Function("wantLong", "tier", "isCollection", "kind", `return ${expr}`)(wantLong, tier, isCollection, kind);
  assert.equal(cap(false, "anon", false, "number"), 1200);
  assert.equal(cap(false, "user", false, "number"), 1200);
  assert.equal(cap(true, "anon", false, "number"), 1200);
  assert.equal(cap(true, "user", false, "number"), 3200);
  assert.equal(cap(true, "admin", false, "number"), 3200);
  assert.equal(cap(false, "anon", true, "number"), 650);
  assert.equal(cap(false, "anon", false, "name_destiny"), 800);
  assert.equal(cap(false, "anon", false, "name_domain"), 700);
  assert.equal(cap(false, "anon", false, "name_lab"), 400);
  assert.equal(cap(false, "anon", false, "other"), 400);
});

test("the content guard, the quota, the budget and the locks are untouched: everything outside the four sites is identical to v100", () => {
  for (const key of ["NAME_READING_BLOCKED", "nameReadingDailyLimit", "name_reading_hold_v1", "lock_name_reading", "ai_quota_check", "reading_quota", "guest: 1, user: 1, guestIpDaily: 3"])
    assert.equal(v101.split(key).length, v100.split(key).length, key);
  // a quota or budget constant that changed would show up as a different count of its literal text
  for (const lit of ["tier === \"anon\" ? 30 : tier === \"user\" ? 200 : null", "lock_name_reading", "NAME_READING_MAX_MODEL_CALLS = 2"])
    assert.equal(v101.includes(lit), v100.includes(lit), lit);
});

test("the candidate parses as a module (syntax check)", () => {
  const f = join(mkdtempSync(join(tmpdir(), "v101-")), "candidate.mjs");
  writeFileSync(f, v101);
  execFileSync(process.execPath, ["--check", f]);
});
