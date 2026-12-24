// The canonical finding identity of the research layer (337, 24.12.2026). This is the JS twin of fn_research_claim_uid (package 20A, owner of finding identity):
//   lower-case, dash variants → "-", quotes/geresh/gershayim removed, all whitespace removed.
// The community defines NO identity of its own. A card holds the evidences that share one claim_uid AND one calculation method, at one number:
// a different number, a different method or a different statement is a different finding. Wording that differs only in spacing, quotes or dashes is one finding;
// every source, researcher and credit of those evidences is kept, and the approval of one evidence never carries to another.
// The earlier set-of-expressions rule (02-finding-identity.sql) is SUPERSEDED: it merged findings across numbers and mixed approved with pending (20A, 24.12.2026).
const DASHES = /[־–—‒‑]/g;
const DROPPED = /["'״׳`‚„“”‘’]/g;
export const claimUid = text => String(text ?? "").toLowerCase().replace(DASHES, "-").replace(DROPPED, "").replace(/\s+/g, "");
export const findingKey = item => claimUid(item.t) + "|" + String(item.m || "");
