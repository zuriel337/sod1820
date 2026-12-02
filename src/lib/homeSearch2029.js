// The Home's opening search (ZURIEL 2.12.2026): one field and a choice of WHERE to search, like the old site's quick search that also opened numbers.
// Every destination is an existing, public 2029 address that already reads the term; nothing is computed here and no new search engine exists:
//   posts      -> the Posts library search (?q=)
//   number     -> the Number page, which takes a number, a word or a phrase (/number/<term>, the same address the Number search form opens)
//   gematria   -> the Gematria calculator seeded with the term (?q=)
// The default is the posts search, exactly as before; without script the form still submits to it (GET /2029/posts?q=).
export const HOME_SEARCH_SCOPES = Object.freeze([
  { key: "posts", chip: "פוסטים", label: "חיפוש בפוסטים", placeholder: "חיפוש בפוסטים" },
  { key: "number", chip: "מספר או ביטוי", label: "חיפוש מספר או ביטוי", placeholder: "מספר, שם או ביטוי" },
  { key: "gematria", chip: "גימטריה", label: "חיפוש בגימטריה", placeholder: "מילה או ביטוי לחישוב" },
]);

export function homeSearchHref(scopeKey, value) {
  const term = String(value || "").trim().replace(/\s+/g, " ");
  if (!term || term.length > 160 || /[\u0000-\u001f\u007f]/.test(term)) return null;
  if (scopeKey === "number") return `/number/${encodeURIComponent(term)}`;
  if (scopeKey === "gematria") return `/gematria?q=${encodeURIComponent(term)}`;
  return `/2029/posts?q=${encodeURIComponent(term)}`;
}
