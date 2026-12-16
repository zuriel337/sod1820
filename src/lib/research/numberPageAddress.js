// One owner of the public Number / expression address: /number/<address>.
// An address is a number (digits) or an expression (any text, kept exactly as it was written). The compatibility prefix
// /2029/number is only used outside the public release; in the public release every internal link, the server redirect and the
// client router use /number. Pure functions shared by the server (api/, public-reading-deploy/) and the browser.
//
// ZURIEL 11.11.2026: public addresses have no /2029; old /2029/number/<address> links stay valid through one permanent
// redirect; a number with leading zeros goes to the canonical number without them (the real zero stays); an expression address is
// never replaced by the number it computes to.

const PUBLIC_RELEASE = import.meta.env?.VITE_PUBLIC_FOUNDATION_PREVIEW === "true"
  || import.meta.env?.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101";

export const NUMBER_PAGE_PUBLIC_BASE = "/number";
export const NUMBER_PAGE_COMPATIBILITY_BASE = "/2029/number";
// The base internal links use in this build.
export const NUMBER_PAGE_BASE = PUBLIC_RELEASE ? NUMBER_PAGE_PUBLIC_BASE : NUMBER_PAGE_COMPATIBILITY_BASE;
export const numberPageUsesPublicBase = () => PUBLIC_RELEASE;

// A number page path in either form, with an address after it.
export const isNumberPagePath = (pathname) => /^\/(?:2029\/)?number\/[^/?#]+/.test(String(pathname || ""));

// The canonical forms live with the route policy (src/lib/publicReadingRelease2029.js) so the server redirect, the client router and
// the link helper cannot drift. Re-exported here for the number surfaces.
export { canonicalNumericAddress, canonicalNumberSegment, canonicalNumberPagePath } from "../publicReadingRelease2029.js";
import { canonicalNumericAddress } from "../publicReadingRelease2029.js";

// The canonical decoded address: numbers lose leading zeros, expressions are returned unchanged.
export const canonicalNumberAddress = (address) => /^\d+$/.test(String(address ?? "")) ? canonicalNumericAddress(address) : String(address ?? "");

// An internal link to a number or an expression, in this build's base.
export const numberPageHref = (address) => `${NUMBER_PAGE_BASE}/${encodeURIComponent(canonicalNumberAddress(address))}`;

// Legacy calculator links (/number/N?from=calc&focus=dna&method=<method>) used `focus=dna` as a section pointer, not as an
// expression: "open the Number Page's convergence axes (צירי ההתכנסות)". ZURIEL (11.11.2026): restore that meaning. The pointer
// opens the existing convergence rendering of the 2029 page (the "עולמות" section, built from the approved convergence cards; the
// connections section when there are none) and is never an expression, so "dna" is not shown as one and nothing is computed for it.
// The legacy `method` belonged to an expression that was never carried in the link, so it is not applied to a calculation; it is
// kept as provenance (legacyMethod) and the address itself is left exactly as it was written.
const LEGACY_FOCUS_SECTION_POINTERS = Object.freeze({ dna: "convergence" });

export function parseNumberExpressionFocus(search = "") {
  const clean = value => value?.trim() ?? "";
  const params = new URLSearchParams(String(search || "").replace(/^\?/, ""));
  const rawExpression = clean(params.get("focus"));
  const legacySection = Object.prototype.hasOwnProperty.call(LEGACY_FOCUS_SECTION_POINTERS, rawExpression.toLowerCase())
    ? LEGACY_FOCUS_SECTION_POINTERS[rawExpression.toLowerCase()] : null;
  const crossingPartner = clean(params.get("cross"));
  if (legacySection) {
    return {
      expression: null,
      method: null,
      crossingPartner: crossingPartner || null,
      explicit: Boolean(crossingPartner),
      legacySection,
      legacyMethod: clean(params.get("method")) || null,
    };
  }
  const expression = rawExpression;
  const method = clean(params.get("method"));
  return {
    expression: expression || null,
    method: method || null,
    crossingPartner: crossingPartner || null,
    explicit: Boolean(expression || crossingPartner),
  };
}
