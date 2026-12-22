import { isNumberPagePath, parseNumberExpressionFocus } from "./numberPageAddress.js";

const squeeze = value => String(value || "").replace(/[=,\s]/g, "");

// A shown gematria that is still a plain link to its number page opens the site's one calculator window (ZURIEL 22.12.2026).
// Only a link whose whole text is the number, the focused expression, or both as one equation, is a shown gematria:
// "דף המספר" links, new-tab links, links that own a dialog and links inside the number page keep their own behaviour.
export function shownGematria(link, here, origin = globalThis.location?.origin) {
  if (!link || link.target === "_blank" || link.getAttribute("aria-haspopup") || isNumberPagePath(here)) return null;
  const url = new URL(link.href, origin), id = url.pathname.match(/^\/(?:2029\/)?number\/(\d+)$/)?.[1];
  if (url.origin !== origin || !id) return null;
  const text = squeeze(link.textContent), focus = parseNumberExpressionFocus(url.search), phrase = squeeze(focus.expression);
  if (text !== id && !(phrase && (text === phrase || text === phrase + id))) return null;
  return { type: "number", id, label: id, resultValue: Number(id), ...(phrase ? { expression: focus.expression, method: focus.method } : {}) };
}
