import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// POSTS_ID_SEQUENCE_SYNC_V1: a safety net that keeps public.posts_id_seq at or above max(posts.id).
// The canonical writers (sys_save_post / admin_save_post) keep allocating max(id)+1; this file must not touch them.
const mig = readFileSync(new URL("../supabase/migrations/20261201170000_posts_id_sequence_sync_v1.sql", import.meta.url), "utf8");
const code = mig.replace(/^--.*$/gm, "");

test("sequence sync: statement-level AFTER INSERT trigger on posts only", () => {
  assert.match(code, /create trigger trg_posts_id_sequence_sync\s+after insert on public\.posts\s+for each statement execute function public\.posts_id_sequence_sync\(\)/);
  assert.doesNotMatch(code, /for each row/i);
  assert.doesNotMatch(code, /after (update|delete)/i);
});

test("sequence sync: only moves forward, never backwards", () => {
  assert.match(code, /if v_max > v_seq then\s+perform setval\('public\.posts_id_seq', v_max, true\);/);
  assert.match(code, /select setval\('public\.posts_id_seq', greatest\(\(select coalesce\(max\(id\), 0\) from public\.posts\), 1\), true\);/);
});

test("sequence sync: no writer, table, column, RLS or grant-widening change", () => {
  assert.doesNotMatch(code, /sys_save_post|admin_save_post/);
  assert.doesNotMatch(code, /\b(create|alter|drop)\s+(table|sequence|policy|index)\b/i);
  assert.doesNotMatch(code, /\bgrant\b/i);
  assert.match(code, /revoke all on function public\.posts_id_sequence_sync\(\) from public, anon, authenticated;/);
  assert.doesNotMatch(code, /\b(delete|truncate|update)\b/i);
});
