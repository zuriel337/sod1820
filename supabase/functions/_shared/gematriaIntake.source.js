// gematriaIntake2029: what one message claims, ready for the server gate gematria_intake_message_v1.
// No AI and no calculation here: the canonical extractor (analysisFlow.extractCandidates) reads the claims line by line,
// and the database engine decides. A line with «= number» that could not be read is returned in `unread`, never dropped.
import { extractCandidates } from "../../../src/lib/analysisFlow.js";

const EDGE = /^[^א-ת]+|[^א-ת]+$/g;
const cleanPhrase = s => String(s || "").replace(/["'׳״’]/g, "").replace(/[*_~\-–—־]/g, " ").replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, " ").replace(EDGE, "").replace(/\s+/g, " ").trim();
// «ובהתאם לכך הפסוק: X = 5»: what stands before the colon introduces the finding and is not part of it.
const LEAD_IN = /^[^=]*:\s+(?=[^=:]*[א-ת][^=:]*=)/;
const CLAIM_LINE = /[א-ת][^=]*=\s*\d{1,6}(?!\d)/;

export function intakeClaims(text) {
  const claims = [], unread = [], seen = new Set();
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!CLAIM_LINE.test(line)) continue;
    const plain = line.replace(/[*_~]/g, " ").replace(/\s+/g, " ").trim().replace(LEAD_IN, "");
    const found = extractCandidates(plain).filter(c => c.type === "explicit-claim" && Number.isInteger(c.value));
    // More than one «phrase = number» on a line: every one must be read, or the whole line goes to review.
    const told = (plain.match(/=\s*\d{1,6}(?!\d)/g) || []).length;
    const values = new Set(found.map(c => c.value));
    if (!found.length || told > values.size) { unread.push(line.slice(0, 160)); if (!found.length) continue; }
    for (const c of found) {
      const claim = { phrase: cleanPhrase(c.text), value: c.value, method: c.method || null };
      const key = JSON.stringify(claim);
      if (claim.phrase && !seen.has(key)) { seen.add(key); claims.push(claim); }
    }
  }
  return { claims, unread };
}

// The one call a channel makes after the sender's identity was proven. `rpc` is the server client's rpc.
export async function admitMessage(rpc, updateId, text) {
  const { claims, unread } = intakeClaims(text);
  if (!claims.length && !unread.length) return { ok: true, claims: [] };
  const { data, error } = await rpc("gematria_intake_message_v1", { p_update_id: updateId, p_claims: claims, p_unread: unread });
  return error ? { ok: false, reason: String(error.message || error) } : data;
}
