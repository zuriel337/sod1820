// The Home's opening search (ZURIEL 2.12.2026): one field and a choice of WHERE to search. Two choices (approved in principle by ZURIEL, 2.12.2026): "פוסטים" and "מספר או גימטריה".
// Every destination is an existing, public 2029 address that already reads the term; nothing is computed here and no new search engine exists:
//   posts   -> the Posts library search (?q=)
//   number  -> a NUMBER (digits only) opens its Number page (/number/<n>); a word or phrase opens the Gematria calculator seeded with it (/gematria?q=)
// The default is the posts search, exactly as before; without script the form still submits to it (GET /2029/posts?q=).
export const HOME_SEARCH_SCOPES = Object.freeze([
  { key: "posts", chip: "פוסטים", label: "חיפוש בפוסטים", placeholder: "חיפוש בפוסטים" },
  { key: "number", chip: "מספר או גימטריה", label: "חיפוש מספר או גימטריה", placeholder: "מספר, מילה או ביטוי" },
]);

const DIGITS = /^\d{1,9}$/;
export function homeSearchHref(scopeKey, value) {
  const term = String(value || "").trim().replace(/\s+/g, " ");
  if (!term || term.length > 160 || /[\u0000-\u001f\u007f]/.test(term)) return null;
  if (scopeKey === "number") return DIGITS.test(term) ? `/number/${Number(term)}` : `/gematria?q=${encodeURIComponent(term)}`;
  return `/2029/posts?q=${encodeURIComponent(term)}`;
}
