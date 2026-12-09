// The round reading counter (ZURIEL 9.12.2026, journal 5733e21f item 3) must not touch the opening bundle, must stay local, and must keep its footprint.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../src/pages/Post2029Page.jsx", import.meta.url), "utf8");
const counter = readFileSync(new URL("../src/components/experience2029/ReadingCounter2029.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/pages/post2029-reading.css", import.meta.url), "utf8");

test("the counter loads on approach, never by a static import (Speed Law: the opening bundle does not grow)", () => {
  assert.match(page, /toolOnApproach2029\(\(\) => import\("\.\.\/components\/experience2029\/ReadingCounter2029\.jsx"\)/);
  assert.doesNotMatch(page, /^import[^\n]*ReadingCounter2029/m);
});

test("the counter is local only: no network, no account, one storage key per Post", () => {
  assert.doesNotMatch(counter, /\bfetch\s*\(|XMLHttpRequest|supabase|sendBeacon|import\s*\(/);
  assert.match(counter, /sod2029:reading-counter:\$\{postId\}/);
  assert.match(counter, /localStorage/);
});

test("the counter offers exactly the specified controls and never claims a person prayed", () => {
  assert.match(counter, /סיימתי קריאה/);
  assert.match(counter, /r29-btn-group/);
  assert.match(counter, /r29-btn is-primary/);
  assert.match(counter, /r29-btn is-quiet/);
  assert.doesNotMatch(counter, /<button[^>]*style=/, "no inline button look: the Royal family only");
  assert.match(counter, /איפוס המונה/);
  assert.match(counter, /ואינה נשלחת לשום מקום/);
  assert.doesNotMatch(counter, /התפללת|התפללתי|נענ|ישועה/);
});

test("the host keeps the footprint of the loaded counter, before and after, so nothing moves", () => {
  assert.match(css, /\[data-sod-reading-counter\]\{[^}]*min-block-size:590px/);
  assert.doesNotMatch(css, /\[data-sod-reading-counter\]:has\(/);
});
