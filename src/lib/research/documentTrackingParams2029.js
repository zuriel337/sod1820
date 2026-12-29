// Visit-attribution parameters (a click id, a campaign tag, the channel a visit arrived from) say where a reader came from, never which
// document was asked for. A link that reaches the site with one of them (a utm_source from an AI answer, a fbclid) is the same document as the
// clean address: it keeps the words of the page and its indexing decision. Search, name, page and every other parameter still make a
// different address and are left alone. Same keys the share link already strips (propagation.js SHARE_STRIP_PARAMS, minus the sharer's
// identity keys, which the server never reads); a pure module so the document handlers can use it without the browser tracker.
const TRACKING_KEYS = new Set(["src", "fbclid", "gclid", "gbraid", "wbraid", "dclid", "msclkid", "igshid", "ttclid", "twclid", "mc_cid", "mc_eid", "_gl", "_ga"]);
export const isDocumentTrackingParam2029 = key => TRACKING_KEYS.has(String(key)) || /^utm_/i.test(String(key));

// Returns the query string (no leading "?") without the attribution keys. Bytes of the kept parameters are not rewritten.
export function withoutTrackingParams2029(search) {
  const raw = String(search ?? "").replace(/^\?/, "");
  if (!raw) return "";
  return raw.split("&").filter(part => part && !isDocumentTrackingParam2029(safeKey(part))).join("&");
}
function safeKey(part) {
  const key = part.split("=")[0];
  try { return decodeURIComponent(key.replace(/\+/g, " ")); } catch { return key; }
}
