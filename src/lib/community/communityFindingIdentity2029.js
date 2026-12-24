// One finding, however it is worded (337, 24.12.2026). PREVIEW-side twin of the proposed SQL function fn_finding_identity_v1
// (supabase/proposed/research-findings-list-337-20261224/02-finding-identity.sql). Keep the two in step; the isolated-database test asserts the same counts.
// The rule: a finding is the SET of expressions it speaks about. «שבנו ↔ משיח» in three wordings, in two messages, is one finding.
// Never merged: two findings that merely share a gematria value, a number or a message; a single expression and a pair of expressions;
// a statement that quotes no expression (kept as its own normalized text).
const NIQQUD = /[\u0591-\u05C7]/g;
const FINAL = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
export const normalizeTerm = s => String(s || "").replace(NIQQUD, "").replace(/[ךםןףץ]/g, c => FINAL[c]).replace(/[^א-ת0-9a-z ]/gi, " ").replace(/\s+/g, " ").trim();
// Quotes are « » and “ ”, or a pair of plain quotes standing on word edges (a Hebrew abbreviation such as תנ"ך or ל״ג is never a quote).
export function findingTerms(text) {
  const src = String(text || "");
  const quoted = [...src.matchAll(/[«“]([^»”]{1,80})[»”]/g), ...src.matchAll(/(?:^|[\s(])"([^"]{1,80})"(?=$|[\s.,;:)])/g)].map(m => normalizeTerm(m[1])).filter(Boolean);
  if (quoted.length) return [...new Set(quoted)].sort();
  // An unquoted relation "A ↔ B (note)" still names its two expressions.
  if (src.includes("↔")) return [...new Set(src.split("↔").map(p => normalizeTerm(p.replace(/\([^)]*\)/g, ""))).filter(Boolean))].sort();
  return [];
}
// The identity is the sorted set of quoted terms, or the whole normalized statement when it quotes none.
export const findingIdentity = text => { const t = findingTerms(text); return t.length ? "set:" + t.join("|") : "text:" + normalizeTerm(text); };
