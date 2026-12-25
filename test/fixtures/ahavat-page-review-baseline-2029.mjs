// The page review of 24.12.2026 read every page again against the scan. Each correction keeps the wording before it, so the text that was on
// the site until then can be rebuilt exactly, and every earlier digest keeps standing. Runtime never imports this.
import { readFileSync } from "node:fs";
export const AHAVAT_PAGE_REVIEW = JSON.parse(readFileSync(new URL("../../docs/research-library/ahavat-torah/page-review.json", import.meta.url), "utf8"));
export function ahavatBeforePageReview(page) {
  const restored = structuredClone(page), row = AHAVAT_PAGE_REVIEW.pages.find(item => item.page === page.pdf_page);
  for (const fix of row?.corrections || []) {
    const [, list, index, key] = /^(\w+)(?:\[(\d+)\])?(?:\.(\w+))?$/.exec(fix.field), holder = index == null ? restored : key ? restored[list]?.[index] : restored[list], name = index == null ? list : key || index;
    // Only the exact corrected wording is taken back. Anything else stays, and fails the digest that follows.
    if (holder && holder[name] === fix.after) holder[name] = fix.before;
  }
  return restored;
}
