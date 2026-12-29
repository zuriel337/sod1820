// Shape contract of the public pulse (fn_ti_activity_pulse2029 → research_pulse_2029) between the SQL that produces it and the screens that read it.
// Incident 8.12.2026: a measurement SQL package changed `computed` from a list to a masked object and a number-page strip kept calling .find on it.
// This module is the check that runs BEFORE such SQL is applied: it reads the SQL text of a proposal, finds the kind of every contract key it
// produces, and compares it with the live contract (test/fixtures/pulse-live-shape-*.json). Read-only: it never connects, never applies anything.
import { readFileSync } from "node:fs";

export const CONTRACT_URL = new URL("../../test/fixtures/pulse-live-shape-20261208.json", import.meta.url);
export const loadContract = (url = CONTRACT_URL) => JSON.parse(readFileSync(url, "utf8"));

export const kindOf = value => value === null ? "null" : Array.isArray(value) ? "array" : typeof value;

// The kind of the value expression that follows `'key',` in a jsonb_build_object list, read from its LEADING producer only: wrappers such as
// coalesce( … ), ( … ) and `select` are looked through; the first producing call decides (jsonb_agg / jsonb_build_array / '[]' = array,
// jsonb_build_object / '{}' = object). Anything else (a column, a literal, arithmetic) is null: not a list or an object.
export function sqlKindOfExpression(expr) {
  let t = String(expr || "").replace(/^\s+/, "");
  for (let i = 0; i < 12; i++) {
    const w = /^(?:coalesce\s*\(|\(|select\s+|to_jsonb\s*\(|nullif\s*\()\s*/i.exec(t);
    if (!w) break;
    t = t.slice(w[0].length);
  }
  if (/^(?:jsonb_agg|json_agg|jsonb_build_array)\s*\(/i.test(t) || /^'\[\s*\]'\s*(?:::\s*jsonb)?/i.test(t)) return "array";
  if (/^(?:jsonb_build_object|jsonb_object_agg)\s*\(/i.test(t) || /^'\{\s*\}'\s*(?:::\s*jsonb)?/i.test(t)) return "object";
  return null;
}

// Every `'key', <expr>` pair of the SQL text for the given keys, with its 1-based line. A key can appear in unrelated objects of a big function;
// the caller decides which findings matter by comparing with the contract (a key whose kind cannot be read is reported as unknown, never as OK).
export function sqlFindings(sql, keys) {
  const out = [];
  for (const key of keys) {
    const re = new RegExp(`'${key}'\\s*,`, "g");
    let m;
    while ((m = re.exec(sql))) {
      const kind = sqlKindOfExpression(sql.slice(m.index + m[0].length));
      out.push({ key, kind, line: sql.slice(0, m.index).split("\n").length });
    }
  }
  return out;
}

// Only keys the SQL actually writes as a TOP-LEVEL answer key matter, and the pulse functions are the only place where these names are the answer's keys.
export const mentionsPulse = sql => /fn_ti_activity_pulse2029|research_pulse_2029/i.test(sql);

// Compare one SQL text with the contract. `keys` defaults to every contract key. Findings of kind null are "unknown" (a person decides).
export function compareSqlWithContract(sql, contract = loadContract(), { keys = Object.keys(contract.kinds) } = {}) {
  const mismatches = [], unknown = [];
  for (const f of sqlFindings(sql, keys)) {
    const want = contract.kinds[f.key];
    if (f.kind === null) { if (want === "array" || want === "object") unknown.push({ ...f, want }); }
    else if (f.kind !== want) mismatches.push({ ...f, want });
  }
  return { mismatches, unknown };
}

// Historical files that legitimately describe an EARLIER shape (before/rollback snapshots and fixtures of superseded packages). They are kept as
// evidence and never applied again; a NEW file is never listed here without a decision recorded in the same change.
export const HISTORICAL_PULSE_SQL = Object.freeze({
  "supabase/proposed/measurement-reliability-20261127/03-floors-by-visitor.rollback.sql": "rollback of the applied package; restores the earlier list shape of `computed` (must not be applied: the contract is the masked object)",
  "supabase/proposed/measurement-reliability-20261127/fixtures/fn_ti_activity_pulse2029.live-20261127.sql": "live snapshot before the package (list shape)",
  "supabase/proposed/measurement-reliability-20261127/fixtures/fn_ti_activity_pulse2029.live-20261130.sql": "live snapshot before the package (list shape)",
  "supabase/proposed/page-views-v6-20261129/fixtures/fn_ti_activity_pulse2029.live-20261127.sql": "live snapshot before the package (list shape)",
  "supabase/proposed/stats-number-pages-combined-20261129/fn_ti_activity_pulse2029.before.sql": "before-snapshot (list shape)",
  "supabase/proposed/stats-number-pages-combined-20261129/fn_ti_activity_pulse2029.after.sql": "superseded proposal, never applied (list shape)",
  "supabase/proposed/statistics-sections-20261121/fn_ti_activity_pulse2029.after.sql": "superseded proposal (list shape)",
  "supabase/proposed/measurement-reliability-20261127/03-floors-by-visitor.sql": "applied 6.12.2026; the patch holds both the pre-image (v_o8, list) and the new text (v_n8, masked object): the contract follows the new text",
});

// ---- verdicts: a check that cannot tell must say so, never pass ----
// Files that mention the pulse function and were READ BY A PERSON, with what they were found to do. A new file is never listed without that reading.
export const REVIEWED_UNVERIFIABLE = Object.freeze({
  "supabase/proposed/pulse-floor-per-measure-337-20261229/apply.sql": { keys: [], reason: "read 29.12.2026: patches fn_ti_activity_pulse2029 in place; no key is added or removed and totals stays an object, but a measure under the floor becomes null" },
  "supabase/proposed/pulse-floor-per-measure-337-20261229/rollback.sql": { keys: [], reason: "read 29.12.2026: the exact reverse of apply.sql; the function returns to its previous text byte for byte" },
  "supabase/proposed/trend-no-single-visitor-337-20261229/apply.sql": { keys: [], reason: "read 29.12.2026: patches fn_ti_activity_pulse2029 in place and adds one new object, `moves` (room -> up, down or flat); no existing key changes. The contract file learns `moves` when this is applied" },
  "supabase/proposed/trend-no-single-visitor-337-20261229/rollback.sql": { keys: [], reason: "read 29.12.2026: the exact reverse of apply.sql" },
  "supabase/proposed/public-search-wall-337-20261229/apply.sql": { keys: [], reason: "read 29.12.2026: the public search list only READS the stored count of researchers of the pulse; it does not touch the pulse function" },
  "supabase/proposed/page-views-v6-20261129/PROPOSAL.sql": { keys: [], reason: "changes the visitor classifier functions; the pulse function appears only in a comment (read 8.12.2026)" },
  "supabase/proposed/open-activity-20261127/PROPOSAL.sql": { keys: ["content"], reason: "builds the open-activity payload (other RPC); its `content` is a list of items of that payload, not the pulse key (read 8.12.2026)" },
});

// PASS: every contract key it builds is the contract's kind, and every list/object key it builds could be read.
// FAIL: a kind differs. UNVERIFIED: a list/object key is built by an expression that cannot be classified, or the file mentions the pulse but builds none of its keys.
export function verdictForSql(sql, contract = loadContract(), { reviewed = null } = {}) {
  const { mismatches, unknown } = compareSqlWithContract(sql, contract);
  const keysSeen = sqlFindings(sql, Object.keys(contract.kinds)).length;
  const skip = new Set(reviewed?.keys || []);
  const open = unknown.filter(u => !skip.has(u.key));
  if (mismatches.length) return { verdict: "FAIL", mismatches, unknown: open, keysSeen };
  if (open.length) return { verdict: "UNVERIFIED", mismatches, unknown: open, keysSeen, why: "a list or object key is built by an expression whose kind cannot be read from the text" };
  if (!keysSeen && !reviewed) return { verdict: "UNVERIFIED", mismatches, unknown: [], keysSeen, why: "the file mentions the pulse function but builds none of its keys: what it changes cannot be checked" };
  return { verdict: "PASS", mismatches, unknown: [], keysSeen };
}

// The contract against a LIVE answer (read-only: `select public.fn_ti_activity_pulse2029(168)` saved as JSON). A key the contract does not know is a
// shape nobody has read yet (UNVERIFIED); a different kind is a FAIL; a key that disappeared is a FAIL.
export function compareContractWithLive(live, contract = loadContract()) {
  const fail = [], unknown = [];
  const answer = live && typeof live === "object" && !Array.isArray(live) ? live : null;
  if (!answer) return { verdict: "FAIL", fail: ["the live answer is not an object"], unknown };
  for (const [key, want] of Object.entries(contract.kinds)) {
    if (!(key in answer)) { fail.push(`${key}: missing in the live answer (contract: ${want})`); continue; }
    const got = kindOf(answer[key]);
    if (got !== want && !(got === "null")) fail.push(`${key}: live ${got}, contract ${want}`);
    if (want === "object" && got === "object" && contract.objects[key]) {
      for (const [inner, kind] of Object.entries(contract.objects[key])) if (inner in answer[key] && kindOf(answer[key][inner]) !== kind && kindOf(answer[key][inner]) !== "null") fail.push(`${key}.${inner}: live ${kindOf(answer[key][inner])}, contract ${kind}`);
      for (const inner of Object.keys(answer[key])) if (!(inner in contract.objects[key])) unknown.push(`${key}.${inner}: not in the contract`);
    }
  }
  for (const key of Object.keys(answer)) if (!(key in contract.kinds)) unknown.push(`${key}: not in the contract`);
  return { verdict: fail.length ? "FAIL" : unknown.length ? "UNVERIFIED" : "PASS", fail, unknown };
}
